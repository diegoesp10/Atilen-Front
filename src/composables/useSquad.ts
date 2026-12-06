import { inject, type InjectionKey, type Ref, type ShallowRef } from 'vue';
import type { SquadDetailDto } from '@/types/api';

/** Contexto que SquadLayoutView ofrece a sus pestañas: la plantilla cargada y cómo recargarla. */
export interface SquadContext {
  squadId: Ref<string>;
  detail: ShallowRef<SquadDetailDto | null>;
  reload: () => Promise<void>;
  /** Vuelve a pedirla sin barra de carga ni spinner y la cambia solo si algo cambió; si falla, se queda la que se veía. */
  refresh: () => Promise<void>;
  /** La subpestaña de «Plantilla» que se eligió (?tab=), para volver a ella desde las otras pestañas; sin ella, la primera. */
  playersTab: Ref<string | undefined>;
}

export const squadKey: InjectionKey<SquadContext> = Symbol('squad');

export function useSquad(): SquadContext {
  const context = inject(squadKey);
  if (!context) throw new Error('useSquad() solo puede usarse dentro de SquadLayoutView.');
  return context;
}
