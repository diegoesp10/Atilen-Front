import { computed, ref, type Ref, type ShallowRef } from 'vue';
import { api } from '@/api';
import { forgetReads } from '@/api/http';
import { useLivePoll } from '@/composables/useLivePoll';
import type { SquadDetailDto } from '@/types/api';

/** Cada cuánto pregunta la página de la plantilla, con la pestaña a la vista, si alguien ha cambiado algo. */
export const SQUAD_LIVE_MS = 15_000;

/** De dónde viene un cambio: el panel de lesiones ya se pone al día solo tras lo suyo; lo demás lo vuelve a pedir todo. */
export type SquadChangeSource = 'roster' | 'injuries';

export interface SquadSyncOptions {
  squadId: Ref<string>;
  detail: ShallowRef<SquadDetailDto | null>;
  /** Recarga silenciosa de la plantilla (la del contexto de la plantilla). */
  refresh: () => Promise<void>;
  /** Mientras se guarda algo desde aquí no se pregunta: lo que se guarda ya pone la página al día. */
  paused?: Ref<boolean>;
}

/**
 * La página de la plantilla al día en todos sus sitios a la vez: fichas, tabla de la temporada, lesionados, sanciones y
 * los que están a prueba. Tras un cambio propio (`changed`: una posición, una baja, un alta, una lesión) se vuelve a
 * pedir la plantilla sin barra de carga y suben las revisiones, con las que cada parte vuelve a pedir lo suyo en silencio
 * (`notify`, si lo guardado ya devuelve la plantilla nueva).
 * Lo que cambia otro (otro miembro del cuerpo técnico, el club, otra pestaña) lo avisa la huella de la plantilla, que se
 * pregunta cada 15 s con la pestaña a la vista: si no coincide con la del detalle que se tiene, se olvida lo leído y se
 * hace lo mismo.
 */
export function useSquadSync({ squadId, detail, refresh, paused }: SquadSyncOptions) {
  // La tabla de la temporada, las sanciones y los que están a prueba.
  const revision = ref(0);
  // El panel de lesiones: no se vuelve a pedir tras lo que hace él mismo.
  const injuriesRevision = ref(0);

  // Ya se tiene la plantilla nueva (la devuelve lo que se ha guardado): solo que cada parte vuelva a pedir lo suyo.
  function notify(source: SquadChangeSource = 'roster') {
    revision.value++;
    if (source !== 'injuries') injuriesRevision.value++;
  }

  async function changed(source: SquadChangeSource = 'roster') {
    // Lo guardado desde aquí ya vacía la caché; lo de otro, no: sin esto la tabla saldría de lo leído hace 30 s.
    forgetReads();
    await refresh();
    notify(source);
  }

  // Sin huella en el detalle (una respuesta de antes), se compara con la última que dio la API.
  let lastSeen: string | null = null;
  useLivePoll(
    async () => {
      if (paused?.value) return;
      const id = squadId.value;
      const { stamp } = await api.squads.stamp(id);
      if (id !== squadId.value || paused?.value) return;
      const known = detail.value?.stamp ?? lastSeen;
      lastSeen = stamp;
      if (!known || known === stamp) return;
      await changed();
    },
    SQUAD_LIVE_MS,
    computed(() => detail.value !== null),
  );

  return { revision, injuriesRevision, changed, notify };
}
