<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import FederationList from '@/components/federations/FederationList.vue';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import type { ClubFederationsDto, Community } from '@/types/federations';
import { communitySourceText } from '@/utils/federations';

/**
 * Las federaciones del club: la nacional y la de su comunidad. La comunidad sale sola (la provincia o la liga de sus equipos;
 * si no, Asturias) y el club la puede cambiar; «Según sus equipos» la vuelve a dejar sola.
 */
const AUTO = 'auto';

const federations = ref<ClubFederationsDto | null>(null);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const saving = ref(false);

async function load() {
  try {
    federations.value = await api.clubs.federations();
  } catch (e) {
    error.value = errorMessage(e);
  }
}

const detectedName = computed(() => federations.value?.communities.find((c) => c.community === federations.value?.detected)?.name ?? '');

const options = computed<SelectOption[]>(() => [
  { value: AUTO, label: `Según sus equipos (${detectedName.value})` },
  ...(federations.value?.communities ?? []).map((c) => ({ value: c.community, label: c.name })),
]);

async function choose(value: string | number | null) {
  const current = federations.value;
  if (!current || typeof value !== 'string') return;
  const community = value === AUTO ? null : (value as Community);
  if (community === current.chosen) return;
  saving.value = true;
  error.value = null;
  notice.value = null;
  try {
    federations.value = await api.clubs.setCommunity(community);
    notice.value = `Tu federación de comunidad es la de ${federations.value.regional.name}.`;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="card">
    <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900">
      Tu federación
      <InfoTip label="Para qué sirve la federación del club">
        Cada equipo tiene la Federación Nacional y la de su comunidad. Cuando acordáis un cambio de horario con otro club, la app
        manda el acuerdo a la Federación Nacional si la liga es nacional y a la de la comunidad si es autonómica. De la federación
        de la comunidad se traen también las fichas de los jugadores de tus plantillas. La comunidad sale sola por la provincia o la liga de tus equipos; si no es la tuya, elígela aquí.
        <template v-if="federations && !federations.chosen"> {{ communitySourceText[federations.detectedFrom] }}</template>
      </InfoTip>
    </h2>

    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
    <Alert v-else-if="notice" kind="success" class="mt-3">{{ notice }}</Alert>
    <LoadingState v-if="!federations && !error" label="Cargando las federaciones" shape="lines" class="mt-3" />

    <template v-if="federations">
      <label class="mt-4 block max-w-sm min-w-0">
        <span class="label">Comunidad</span>
        <SearchSelect
          id="club-community"
          :model-value="federations.chosen ?? AUTO"
          :options="options"
          :disabled="saving"
          aria-label="Comunidad de la federación del club"
          @update:model-value="choose"
        />
      </label>
      <FederationList class="mt-4" :national="federations.national" :regional="federations.regional" />
    </template>
  </section>
</template>
