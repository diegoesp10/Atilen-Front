<script setup lang="ts">
import { computed } from 'vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import { useResendVerification } from '@/composables/useResendVerification';
import type { ClubDto } from '@/types/api';
import { prefersReducedMotion } from '@/utils/motion';
import { gettingStartedSteps, type GettingStartedStep } from './gettingStarted';

/**
 * «Primeros pasos» del club recién llegado: lo que le falta para ponerse en marcha, con el botón que lo hace o lleva a
 * donde se hace. Se calcula de lo que ya tiene el club; con todo hecho, no se pinta.
 */
const props = defineProps<{ club: ClubDto; busy: boolean }>();
const emit = defineEmits<{ openSquad: [teamId: string] }>();

const { pending, sending, resend } = useResendVerification();

const steps = computed(() => gettingStartedSteps(props.club));
const doneCount = computed(() => steps.value.filter((s) => s.done).length);
const finished = computed(() => doneCount.value === steps.value.length);
/** El primero por hacer va destacado: es por donde seguir. */
const nextKey = computed(() => steps.value.find((s) => !s.done)?.key ?? null);

const teamWithoutSquad = computed(() => props.club.teams.find((t) => !t.squadId && t.seasonId) ?? null);
const firstSquad = computed(() => props.club.teams.find((t) => t.squadId) ?? null);

/** Baja a una sección de la misma página y deja el foco en su primer campo, si lo tiene. */
function goTo(sectionId: string, focusId?: string) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  section.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

/** Si el paso tiene botón aquí (que el técnico entre, por ejemplo, depende de él). */
function actionable(step: GettingStartedStep): boolean {
  switch (step.key) {
    case 'verify':
      return pending.value;
    case 'squad':
      return !!teamWithoutSquad.value;
    case 'players':
      return !!firstSquad.value;
    case 'redeem':
      return false;
    default:
      return true;
  }
}

const stepTone = (step: GettingStartedStep) =>
  step.done ? 'border-success-line bg-success-soft text-success-strong' : step.key === nextKey.value ? 'border-brand-400 bg-brand-500/15 text-brand-500' : 'border-line text-slate-500';
</script>

<template>
  <PanelCard
    v-if="!finished"
    eyebrow="Primeros pasos"
    title="Pon en marcha tu club"
    heading-id="club-getting-started"
    title-class="text-lg font-semibold text-slate-900"
    collapse-key="club.getting-started"
    class="mb-6"
  >
    <template #aside>
      <p class="flex items-center self-end text-sm text-slate-500 pointer-coarse:min-h-tap">{{ doneCount }} de {{ steps.length }} hechos</p>
    </template>
    <div
      class="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      aria-label="Primeros pasos hechos"
      :aria-valuenow="doneCount"
      aria-valuemin="0"
      :aria-valuemax="steps.length"
    >
      <div class="h-full rounded-full bg-brand-500 transition-[width]" :style="{ width: `${(doneCount / steps.length) * 100}%` }" />
    </div>

    <ol class="mt-4 space-y-3">
      <li v-for="(step, index) in steps" :key="step.key" class="flex gap-3">
        <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold" :class="stepTone(step)">
          <Icon v-if="step.done" icon="check" class="h-3.5 w-3.5" />
          <template v-else>{{ index + 1 }}</template>
          <span class="sr-only">{{ step.done ? '(hecho)' : '(por hacer)' }}</span>
        </span>
        <div class="min-w-0 flex-1 pt-0.5">
          <p class="break-words font-medium" :class="step.done ? 'text-slate-500' : 'text-slate-900'">{{ step.title }}</p>
          <template v-if="!step.done">
            <p class="mt-0.5 text-sm text-slate-600">{{ step.detail }}</p>
            <div v-if="actionable(step)" class="mt-2 flex flex-wrap gap-2">
              <button
                v-if="step.key === 'verify'"
                v-busy="sending"
                type="button"
                class="btn-secondary text-xs pointer-coarse:min-h-tap"
                :disabled="sending"
                @click="resend"
              >
                Mandar el correo otra vez
              </button>
              <button v-else-if="step.key === 'teams'" type="button" class="btn-secondary text-xs pointer-coarse:min-h-tap" @click="goTo('equipos')">Ir a los equipos</button>
              <button
                v-else-if="step.key === 'squad' && teamWithoutSquad"
                v-busy="busy"
                type="button"
                class="btn-secondary text-xs pointer-coarse:min-h-tap"
                :disabled="busy"
                @click="emit('openSquad', teamWithoutSquad.teamId)"
              >
                Abrir la plantilla de {{ teamWithoutSquad.teamName }}
              </button>
              <button
                v-else-if="step.key === 'appoint'"
                type="button"
                class="btn-secondary text-xs pointer-coarse:min-h-tap"
                @click="goTo('nombrar-tecnico', 'ap-name')"
              >
                Nombrar a un técnico
              </button>
              <RouterLink
                v-else-if="step.key === 'players' && firstSquad?.squadId"
                :to="{ name: 'squad', params: { squadId: firstSquad.squadId } }"
                class="btn-secondary text-xs pointer-coarse:min-h-tap"
              >
                Ver la plantilla
              </RouterLink>
              <RouterLink v-else-if="step.key === 'license'" :to="{ name: 'licenses' }" class="btn-secondary text-xs pointer-coarse:min-h-tap">
                Ver la licencia
              </RouterLink>
            </div>
          </template>
        </div>
      </li>
    </ol>
  </PanelCard>
</template>
