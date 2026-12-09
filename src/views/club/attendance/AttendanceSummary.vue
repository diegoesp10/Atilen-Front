<script setup lang="ts">
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import InfoTip from '@/components/ui/InfoTip.vue';
import StatCard from '@/components/ui/StatCard.vue';
import type { ClubAttendanceTeamDto, MatchAttendanceDto } from '@/types/attendance';
import { formatKickoff } from '@/utils/format';
import { fixture, result } from './clubAttendance';
import type { SummaryCard, SummaryView } from './useAttendanceSeason';

/** Resumen: lo que va de temporada (de media o en total) o, con un partido elegido, solo ese partido. */
defineProps<{
  picked: MatchAttendanceDto | null;
  showTeamNames: boolean;
  seasonLabel: string | null;
  selectedTeam: ClubAttendanceTeamDto | null;
  summaryCards: SummaryCard[];
  summaryOptions: ChoiceOption<SummaryView>[];
}>();
const summaryView = defineModel<SummaryView>('summaryView', { required: true });
const emit = defineEmits<{ unpick: [] }>();

</script>

<template>
  <section class="@container mb-6" aria-labelledby="attendance-summary-title">
    <div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <div class="min-w-0 flex-1 basis-48">
        <div class="flex items-center gap-1">
          <h2 id="attendance-summary-title" class="min-w-0 break-words font-semibold text-slate-900">
            <template v-if="picked">{{ fixture(picked) }}<span v-if="result(picked)" class="ml-1.5 font-figures tabular-nums text-slate-600">{{ result(picked) }}</span></template>
            <template v-else>Lo que va de temporada</template>
          </h2>
          <InfoTip class="-my-1" label="Qué cifras salen en el resumen">
            <template v-if="picked">
              Las cifras de este partido y, debajo, la media de la temporada para compararlas. «Ver la temporada» quita
              el partido elegido y vuelve a lo que va de temporada.
            </template>
            <template v-else>
              Lo que va de temporada en los partidos en casa apuntados: «Media por partido» reparte lo de todos entre
              los partidos apuntados y «Total» lo suma. Los partidos sin apuntar no cuentan. Elige un partido en la
              tabla o en el calendario para ver solo sus cifras.
            </template>
          </InfoTip>
        </div>
        <p class="text-xs text-slate-500">
          <template v-if="picked">{{ formatKickoff(picked.match.kickoffAt) }}<template v-if="showTeamNames"> · {{ picked.teamName }}</template><template v-if="picked.isOpen"> · en directo</template></template>
          <template v-else>Temporada {{ seasonLabel ?? 'actual' }}<template v-if="selectedTeam"> · {{ selectedTeam.teamName }}</template></template>
        </p>
      </div>
      <button v-if="picked" type="button" class="btn-secondary btn-sm" title="Quitar el partido elegido y volver a lo que va de temporada" @click="emit('unpick')">
        <Icon icon="xmark" class="mr-1.5 h-3 w-3" />Ver la temporada
      </button>
      <ChoiceToggle v-else v-model="summaryView" :options="summaryOptions" label="Cifras de la temporada" size="xs" min-item="8rem" />
    </div>
    <div class="grid grid-cols-1 gap-3 @sm:grid-cols-2 @4xl:grid-cols-4">
      <StatCard v-for="card in summaryCards" :key="card.key" :label="card.label" :value="card.value" :hint="card.hint" :accent="card.accent" />
    </div>
  </section>
</template>
