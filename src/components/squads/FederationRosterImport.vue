<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import FederationRosterModal from '@/components/squads/FederationRosterModal.vue';
import Badge from '@/components/ui/Badge.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { confirmDialog } from '@/composables/useConfirm';
import type { SquadDetailDto } from '@/types/api';
import type { FederationRosterPreviewDto, FederationRosterSourceDto } from '@/types/federations';

// «Proveedor de datos» en la gestión de la plantilla: trae las fichas de la federación de la comunidad del equipo. Primero
// se mira qué publica y qué falta (sin tocar nada) y luego el cuerpo técnico elige cuáles entran y con qué posición.
const props = defineProps<{ squadId: string; disabled?: boolean }>();
const emit = defineEmits<{ imported: [detail: SquadDetailDto]; notice: [text: string]; error: [text: string] }>();

const source = ref<FederationRosterSourceDto | null>(null);
const sourceFailed = ref(false);
const loading = ref(false);
const preview = ref<FederationRosterPreviewDto | null>(null);
const modalOpen = ref(false);

async function loadSource(id: string) {
  source.value = null;
  sourceFailed.value = false;
  try {
    const fresh = await api.squads.federationRosterSource(id, true);
    if (id === props.squadId) source.value = fresh;
  } catch {
    // Sin saber de qué federación, el botón sigue: la consulta dirá lo que pase.
    if (id === props.squadId) sourceFailed.value = true;
  }
}
watch(() => props.squadId, (id) => void loadSource(id), { immediate: true });

// Lo que impide traerlas, a la vista: es lo que hay que saber, no una explicación.
const unavailable = computed(() => {
  const s = source.value;
  if (!s) return null;
  switch (s.availability) {
    case 'NoSource':
      return `Todavía no podemos traer las fichas de la federación de ${s.communityName}: añade los jugadores con «Añadir jugador».`;
    case 'PastSeason':
      return 'La federación solo publica las fichas de la temporada en curso, y esta plantilla es de otra.';
    case 'NotPublished':
      return `La federación de ${s.communityName} no publica las fichas de los equipos de ${s.category ?? 'esta categoría'}.`;
    case 'TeamNotLinked':
      return `Tu equipo todavía no está enlazado con la web de la federación de ${s.communityName}: se enlaza solo cuando se descarga el acta de uno de sus partidos.`;
    default:
      return null;
  }
});

const blocked = computed(() => {
  if (loading.value) return 'Consultando la web de la federación';
  if (props.disabled) return 'Espera a que termine lo que se está guardando';
  if (!source.value && !sourceFailed.value) return 'Mirando de qué federación son las fichas';
  return unavailable.value ?? undefined;
});

const federationName = computed(() => (source.value ? `la federación de ${source.value.communityName}` : 'la federación'));

// Va a la web de la federación, que se consulta con pausas: se avisa en cada clic de que puede tardar.
async function check() {
  if (blocked.value) return;
  const ok = await confirmDialog({
    title: `Importar fichas de ${federationName.value}`,
    message: `Se consulta la web de ${federationName.value} y verás las fichas que no están en la plantilla para elegir cuáles añadir y su posición; las que ya tienes no se repiten. Puede tardar uno o dos minutos.`,
    confirmLabel: 'Consultar fichas',
  });
  if (!ok) return;
  loading.value = true;
  try {
    const result = await api.squads.previewFederationRoster(props.squadId);
    if (result.new.length > 0 || result.unclear.length > 0) {
      preview.value = result;
      modalOpen.value = true;
    } else {
      emit('notice', upToDate(result));
    }
  } catch (e) {
    emit('error', errorMessage(e));
  } finally {
    loading.value = false;
  }
}

function upToDate(result: FederationRosterPreviewDto) {
  const all = `Ya tienes todas las fichas que publica la federación de ${result.communityName} (${result.published}).`;
  const left = result.left.length;
  if (left === 0) return all;
  return left === 1
    ? `${all} Una es de un jugador que diste de baja: si vuelve, reincorpóralo desde «De baja».`
    : `${all} ${left} son de jugadores que diste de baja: si vuelven, reincorpóralos desde «De baja».`;
}

function onImported(detail: SquadDetailDto, added: number) {
  modalOpen.value = false;
  emit('imported', detail);
  emit('notice', added === 1 ? 'Una ficha de la federación añadida a la plantilla.' : `${added} fichas de la federación añadidas a la plantilla.`);
}
</script>

<template>
  <div>
    <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Proveedor de datos</p>
    <div class="mt-2 flex flex-wrap items-center gap-2">
      <button type="button" class="btn-secondary btn-sm" v-busy="loading" :disabled="!!blocked" :title="blocked ?? 'Mira qué fichas de la federación faltan; antes te pide confirmación'" @click="check">
        <Icon icon="download" class="mr-1.5 h-3 w-3" />Importar fichas de la federación
      </button>
      <Badge v-if="source" :title="`Federación de la comunidad de tu equipo: ${source.communityName}`">
        <Icon icon="location-dot" class="mr-1 h-2.5 w-2.5" />{{ source.communityName }}
      </Badge>
      <InfoTip label="Cómo se traen las fichas de la federación">
        Se consulta la web de la federación de la comunidad de tu equipo y verás las fichas que no están en la plantilla: eliges
        cuáles añadir y su posición. Nadie tiene dos fichas: si ya está, aunque se escriba distinto, o lo diste de baja, no se
        repite. La comunidad es la de la federación que elige el club en Configuración o, si no eligió ninguna, la de donde juega
        el equipo. La web de la federación se consulta con pausas para no saturarla: puede tardar uno o dos minutos y, si se ha
        consultado mucho, te dice a qué hora volver a intentarlo.
      </InfoTip>
    </div>
    <p v-if="loading" class="mt-2 text-xs text-slate-500">Consultando la web de {{ federationName }}: puede tardar uno o dos minutos.</p>
    <p v-else-if="unavailable" class="mt-2 text-xs text-warning">{{ unavailable }}</p>

    <FederationRosterModal :open="modalOpen" :squad-id="squadId" :preview="preview" @close="modalOpen = false" @imported="onImported" />
  </div>
</template>
