<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '@/api';
import Alert from '@/components/ui/Alert.vue';
import TerritoryLeagueSelect from '@/components/competitions/TerritoryLeagueSelect.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import MyClubBadge from '@/components/teams/MyClubBadge.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import VerifiedBadge from '@/components/clubs/VerifiedBadge.vue';
import { useAsync } from '@/composables/useAsync';
import { useMyClub } from '@/composables/useMyClub';
import { useAuthStore } from '@/stores/auth';
import { useSeasonStore } from '@/stores/season';
import { competitionOptions, firstChoice } from '@/utils/territories';

const season = useSeasonStore();

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const competitions = useAsync(() => api.competitions.list());

const selectedId = ref<string | null>(typeof route.query.competition === 'string' ? route.query.competition : null);

const { withMyClubFirst, isMine } = useMyClub();

const list = computed(() => competitions.data.value ?? []);
const selected = computed(() => list.value.find((c) => c.id === selectedId.value) ?? null);

/** Las ligas para elegir primero su ámbito (Nacional, Asturias… y las comunidades que vayan llegando) y luego la liga. */
const leagueOptions = computed(() => withMyClubFirst(competitionOptions(list.value)));

/** De entrada, la primera de la lista: la de tu club (jugador, técnico o club) o, si no, la primera nacional. */
watch(leagueOptions, (options) => {
  if (options.length === 0 || options.some((o) => o.value === selectedId.value)) return;
  selectedId.value = firstChoice(options);
}, { immediate: true });

const teams = useAsync(() => (selectedId.value ? api.teams.list(selectedId.value) : Promise.resolve([])), { immediate: false });
/** Tu club, el primero. */
const orderedTeams = computed(() => [...(teams.data.value ?? [])].sort((a, b) => Number(isMine(b.id)) - Number(isMine(a.id))));

watch(selectedId, (id) => {
  if (!id) return;
  if (route.query.competition !== id) void router.replace({ query: { ...route.query, competition: id } });
  void teams.run();
}, { immediate: true });

const subtitle = 'Elige el ámbito y la liga para ver equipos, calendarios y plantillas.';
</script>

<template>
  <PageHeader title="Equipos" :subtitle="subtitle" />

  <Alert v-if="auth.isCoach && auth.coachSquads.length === 0" kind="info" class="mb-4">
    Todavía no estás en ninguna plantilla. Pide a tu club tu código de acceso y
    <RouterLink to="/codigo-acceso" class="font-medium underline">canjéalo aquí</RouterLink>: entrarás directamente en la plantilla de tu equipo.
  </Alert>

  <LoadingState v-if="competitions.loading.value && !competitions.data.value" label="Cargando las competiciones" shape="cards" />
  <Alert v-else-if="competitions.error.value" kind="error">{{ competitions.error.value }}</Alert>
  <Alert v-else-if="!competitions.data.value || competitions.data.value.length === 0" kind="warning">
    <template v-if="!season.isCurrent">No hay ligas guardadas de la temporada {{ season.selected?.label }}.</template>
    <template v-else>Todavía no hay ligas cargadas. Estamos descargando las ligas; vuelve a mirar en unos minutos.</template>
  </Alert>

  <template v-else>
    <TerritoryLeagueSelect id="teams" v-model="selectedId" :options="leagueOptions" class="mb-6" />

    <h2 v-if="selected" class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
      {{ selected.name }} · {{ selected.seasonLabel ?? 'sin temporada' }}
    </h2>

    <LoadingState v-if="teams.loading.value && !teams.data.value" label="Cargando los equipos" shape="cards" :count="9" />
    <Alert v-else-if="teams.error.value" kind="error">{{ teams.error.value }}</Alert>

    <div v-else-if="teams.data.value" class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" :class="{ 'is-refreshing': teams.loading.value }" :aria-busy="teams.loading.value">
      <RouterLink
        v-for="team in orderedTeams"
        :key="team.id"
        :to="{ name: 'team', params: { teamId: team.id } }"
        :data-track="team.name"
        class="card flex items-center gap-4 transition hover:border-brand-400/60 hover:shadow"
        :class="isMine(team.id) ? 'border-accent-400/60 bg-brand-500/15 ring-1 ring-accent-400/40' : ''"
      >
        <TeamCrest :src="team.crestUrl" :name="team.name" :short-name="team.shortName" size="lg" />
        <div class="min-w-0 flex-1">
          <!-- El espacio duro deja la insignia pegada a la última palabra si el nombre parte línea. -->
          <p class="break-words font-medium text-slate-900">{{ team.name }}<template v-if="team.clubVerifiedAt">&nbsp;<VerifiedBadge :since="team.clubVerifiedAt" in-link /></template></p>
          <p class="text-xs text-slate-500">
            <template v-if="team.position">{{ team.position }}º · {{ team.points }} pts · {{ team.played }} PJ</template>
            <template v-else>Sin clasificación</template>
          </p>
          <MyClubBadge v-if="isMine(team.id)" class="mt-1.5" />
        </div>
      </RouterLink>
    </div>
  </template>
</template>
