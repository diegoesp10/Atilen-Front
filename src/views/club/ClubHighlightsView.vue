<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import StatCard from '@/components/ui/StatCard.vue';
import TeamName from '@/components/teams/TeamName.vue';
import ClubHighlightsPlayer from '@/components/highlights/ClubHighlightsPlayer.vue';
import { useAuthStore } from '@/stores/auth';
import type { ClubHighlightsDto, HighlightDto } from '@/types/highlights';

// El reproductor se descarga al abrir una jugada.
const HighlightPlayerModal = defineAsyncComponent(() => import('@/components/highlights/HighlightPlayerModal.vue'));

/**
 * Jugadas destacadas de los jugadores del club (solo la cuenta del club): por equipo, cuántas les cubre ahora la licencia
 * de las que les corresponden y las suyas de los vídeos del club, para verlas. Los que ya se fueron salen aparte: sus
 * jugadas pasaron a su cuenta y ya no cuentan. El club no las cambia ni las quita: son de cada jugador.
 */
const auth = useAuthStore();

const data = shallowRef<ClubHighlightsDto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    data.value = await api.highlights.club();
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
if (auth.isClub) void load();

const players = computed(() => {
  const seen = new Set<string>();
  for (const team of data.value?.teams ?? []) for (const p of team.players) seen.add(p.playerId);
  return seen.size;
});
const fullPlayers = computed(() => {
  const d = data.value;
  if (!d || d.perPlayer === 0) return 0;
  const full = new Set<string>();
  for (const team of d.teams) for (const p of team.players) if (p.covered >= d.perPlayer) full.add(p.playerId);
  return full.size;
});
// Sin ninguna jugada en todo el club, en vez de una fila «Ninguna jugada» por jugador se dice qué hacer para tenerlas.
const hasHighlights = computed(() => {
  const d = data.value;
  return !!d && [...d.teams.flatMap((t) => t.players), ...d.former].some((p) => p.highlights.length > 0);
});

const selected = shallowRef<HighlightDto | null>(null);
const playing = ref(false);
function play(highlight: HighlightDto) {
  selected.value = highlight;
  playing.value = true;
}

const storage = { name: 'club-storage' };
</script>

<template>
  <div class="mx-auto max-w-medium">
    <PageHeader
      title="Jugadas destacadas"
      subtitle="Las que tus jugadores guardan de los vídeos del club y cuántas les cubre la licencia. Solo lo ve la cuenta del club."
    />

    <Alert v-if="!auth.isClub" kind="warning">Solo la cuenta del club ve las jugadas de sus jugadores.</Alert>

    <template v-else>
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <LoadingState v-if="loading && !data" label="Cargando las jugadas del club" shape="page" />

      <div v-if="data" class="space-y-6">
        <section class="card">
          <div class="flex items-center gap-1">
            <h2 class="font-semibold text-slate-900">Lo que cubre el club</h2>
            <InfoTip label="Cómo se cubren las jugadas">
              La licencia del club cubre a cada jugador {{ data.perPlayer }} jugadas a la vez: si quita una, recupera su sitio. Las del
              cuerpo técnico las cubre todas. Con su licencia de jugador puede guardar más, y esas no cuentan para el club. Cuando un
              jugador deja el club, sus jugadas pasan a su cuenta y dejan de contar. Todas ocupan el espacio de vídeo de su equipo mientras
              las cubra el club.
            </InfoTip>
          </div>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Cubiertas ahora" :value="data.covered" :hint="players === 1 ? 'de 1 jugador con cuenta' : `de ${players} jugadores con cuenta`" accent />
            <StatCard label="Por jugador" :value="data.perPlayer" hint="a la vez, con la licencia del club" />
            <StatCard label="Sin sitio" :value="fullPlayers" :hint="fullPlayers === 1 ? 'jugador con todas las suyas' : 'jugadores con todas las suyas'" />
          </div>
          <p class="mt-3 text-xs text-slate-500">
            Lo que ocupan, en el <RouterLink :to="storage" class="font-medium text-accent-400 hover:underline">espacio de vídeo</RouterLink>.
          </p>
        </section>

        <EmptyState v-if="data.teams.length === 0" icon="film" title="Sin equipos">Cuando vinculéis un equipo, aquí saldrán sus jugadores.</EmptyState>
        <EmptyState v-else-if="!hasHighlights" icon="film" title="Aún no hay jugadas">
          Las guardan tus jugadores desde el vídeo de un partido de su plantilla («Ver» y, bajo el reproductor, «Guardar como jugada»),
          o se las manda su cuerpo técnico. Aquí verás las de cada uno y cuántas les cubre la licencia.
        </EmptyState>

        <template v-else>
          <section v-for="team in data.teams" :key="team.teamId" class="card">
            <h2 class="min-w-0 font-semibold text-slate-900">
              <TeamName :name="team.teamName" :team-id="team.teamId" size="sm" />
            </h2>
            <ul v-if="team.players.length" class="mt-2 divide-y divide-line">
              <ClubHighlightsPlayer v-for="p in team.players" :key="p.playerId" :player="p" :per-player="data.perPlayer" @play="play" />
            </ul>
            <p v-else class="mt-2 text-sm text-slate-500">Ningún jugador de este equipo tiene cuenta en la app todavía.</p>
          </section>
        </template>

        <section v-if="data.former.length" class="card">
          <div class="flex items-center gap-1">
            <h2 class="font-semibold text-slate-900">Ya no están en el club</h2>
            <InfoTip label="Jugadas de quien se fue">
              Al dejar el club, sus jugadas pasaron a su cuenta: ya no cuentan en lo que cubre el club. Las ves porque salen de vuestros vídeos.
            </InfoTip>
          </div>
          <ul class="mt-2 divide-y divide-line">
            <ClubHighlightsPlayer v-for="p in data.former" :key="p.playerId" :player="p" :per-player="data.perPlayer" @play="play" />
          </ul>
        </section>
      </div>
    </template>

    <HighlightPlayerModal v-if="selected" :open="playing" :highlight="selected" @close="playing = false" />
  </div>
</template>
