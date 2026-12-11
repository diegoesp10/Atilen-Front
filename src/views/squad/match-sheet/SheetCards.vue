<script setup lang="ts">
import { computed } from 'vue';
import CardMarks from '@/components/sheet/CardMarks.vue';
import StarterMark from '@/components/sheet/StarterMark.vue';
import { videoActionsTitle } from '@/components/sheet/internalSheet';
import PlayerName from '@/components/players/PlayerName.vue';
import Badge from '@/components/ui/Badge.vue';
import CardIcon from '@/components/ui/CardIcon.vue';
import RatingBadge from '@/components/ui/RatingBadge.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import { positionShortLabels } from '@/utils/format';
import { noSpin, numericColumns, useSheetCells, type NumberKey, type SheetGridProps, type SheetSortKey } from './sheetGrid';
import { cannotPlay, hasNote, onPlayedChange, suspendedText, type Row } from './sheetRows';

/**
 * El acta en fichas, una por jugador con sus casillas en rejilla, que se recoloca a cualquier ancho: la forma del FitBox de
 * la página cuando ni apretada cabe la tabla (stacked). Como aquí no hay cabeceras que pulsar, se ordena con un desplegable.
 */
const props = defineProps<SheetGridProps>();
const emit = defineEmits<{ sort: [key: SheetSortKey]; note: [row: Row] }>();

const { officialCell, officialTitle, dorsalTitle } = useSheetCells(props);
const sortSheet = (key: SheetSortKey) => emit('sort', key);

const cardFields: { key: NumberKey; label: string; title: string; max?: number }[] = [
  { key: 'minutesPlayed', label: 'Min', title: 'Minutos', max: 120 },
  ...numericColumns,
];

// En fichas (cuando ni apretada cabe la tabla) no hay cabeceras que pulsar: se elige la columna en un desplegable.
const sortOptions = computed<SelectOption[]>(() => [
  { value: 'player', label: 'Jugador' },
  ...(props.canEdit ? [{ value: 'played', label: 'Jugó' }, { value: 'dorsal', label: 'Dorsal' }] : []),
  { value: 'started', label: 'Titular' },
  { value: 'minutes', label: 'Minutos' },
  ...numericColumns.map((column) => ({ value: column.key, label: column.title })),
  { value: 'yellowCards', label: 'Tarjetas amarillas' },
  { value: 'redCard', label: 'Tarjeta roja' },
  { value: 'rating', label: 'Nota' },
]);
const sortDirection = computed(() =>
  (props.sortKey === 'player' ? (props.sortDesc ? 'De la Z a la A' : 'De la A a la Z') : props.sortDesc ? 'De mayor a menor' : 'De menor a mayor'));
</script>

<template>
  <div class="hidden group-data-[stacked]/sheet:block">
    <div class="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
      <span class="shrink-0 text-xs text-slate-500">Ordenar por</span>
      <SearchSelect
        class="min-w-0 flex-1"
        size="sm"
        nowrap
        :searchable="false"
        :model-value="sortKey"
        :options="sortOptions"
        aria-label="Columna por la que se ordena el acta"
        @update:model-value="(key) => { if (key !== sortKey) sortSheet(key as SheetSortKey); }"
      />
      <button
        type="button"
        class="btn-ghost shrink-0 px-2 py-1"
        :title="`${sortDirection}: pulsa para darle la vuelta`"
        :aria-label="`${sortDirection}: darle la vuelta al orden`"
        @click="sortSheet(sortKey)"
      >
        <Icon :icon="sortDesc ? 'arrow-down-wide-short' : 'arrow-up-short-wide'" class="h-3.5 w-3.5" />
      </button>
    </div>
    <template v-for="group in groups" :key="group.key">
      <p v-if="group.label" class="bg-surface-2 px-3 py-1.5 font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
        {{ group.label }} ·
        <template v-if="canEdit">{{ group.rows.filter((r) => r.played).length }} de {{ group.rows.length }} en el acta</template>
        <template v-else>{{ group.rows.length }}</template>
      </p>
      <div
        v-for="row in group.rows"
        :key="row.squadPlayerId"
        class="border-t border-slate-100 px-3 py-2.5 first:border-t-0"
        :class="[
          row.played ? (row.started ? 'shadow-[inset_3px_0_0_var(--color-starter-solid)]' : 'bg-slate-500/[0.06]') : 'text-slate-400',
        ]"
      >
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <!-- Con el dedo, la casilla se marca en toda su etiqueta, de 44 × 44 px -->
          <label v-if="canEdit" class="inline-flex shrink-0 cursor-pointer items-center justify-center pointer-coarse:min-w-tap">
            <input
              v-model="row.played"
              type="checkbox"
              class="h-4 w-4 shrink-0 rounded border-slate-300 text-accent-400 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="cannotPlay(row)"
              :title="cannotPlay(row) ? `${suspendedText(row)}: no puede salir en el acta como que jugó` : 'Jugó'"
              :aria-label="`${row.player.fullName} jugó`"
              @change="onPlayedChange(row)"
            />
          </label>
          <span v-if="canEdit" class="shrink-0 text-xs tabular-nums" :class="row.officialShirt !== null ? 'font-semibold text-slate-700' : 'text-slate-400'" :title="dorsalTitle(row)">
            {{ row.officialShirt !== null ? `#${row.officialShirt}` : '#—' }}
          </span>
          <PlayerName :name="row.player.fullName" :photo-url="row.player.photoUrl" class="font-medium" :class="row.played ? 'text-slate-800' : ''" />
          <span v-if="row.player.position" class="text-xs text-slate-400">{{ positionShortLabels[row.player.position] }}</span>
          <Badge v-if="canEdit && row.suspended" tone="red" :title="`${suspendedText(row)}: no puede salir en el acta como que jugó`"><Icon icon="ban" class="mr-1 h-2.5 w-2.5" />Sancionado</Badge>
          <Badge v-else-if="canEdit && hasCallUp && !row.called" tone="amber" title="No iba en la convocatoria: se ha añadido al acta"><Icon icon="plus" class="mr-1 h-2.5 w-2.5" />Fuera de la convocatoria</Badge>
          <span class="ml-auto inline-flex shrink-0 items-center gap-1">
            <RatingBadge v-if="row.played" :rating="row.rating" size="sm" :empty-title="pendingRatingTitle" />
            <Icon v-if="row.played && row.actionsFromVideo" icon="video" class="text-2xs text-warning" :title="videoActionsTitle" />
          </span>
        </div>
        <div v-if="canEdit || row.played" class="mt-2 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
          <label class="flex flex-col items-center gap-1 rounded text-2xs text-slate-500" :class="officialCell(row, 'started')" :title="officialTitle(row, 'started') ?? 'Titular'">
            Tit
            <input v-if="canEdit" v-model="row.started" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-accent-400" :disabled="!row.played" :aria-label="`${row.player.fullName} titular`" />
            <StarterMark v-else :started="row.started" />
          </label>
          <label
            v-for="field in cardFields"
            :key="field.key"
            class="flex min-w-0 flex-col items-center gap-0.5 rounded text-2xs text-slate-500"
            :class="field.key === 'minutesPlayed' || field.key === 'goals' ? officialCell(row, field.key) : ''"
            :title="(field.key === 'minutesPlayed' || field.key === 'goals' ? officialTitle(row, field.key) : undefined) ?? field.title"
          >
            {{ field.label }}
            <input
              v-if="canEdit"
              v-model.number="row[field.key]"
              type="number"
              min="0"
              :max="field.max"
              class="input w-full px-1 py-1 text-center text-sm"
              :class="noSpin"
              :disabled="!row.played"
              :aria-label="`${field.title} de ${row.player.fullName}`"
            />
            <span v-else class="text-sm tabular-nums text-slate-800">{{ row[field.key] }}</span>
          </label>
          <label class="flex min-w-0 flex-col items-center gap-0.5 rounded text-2xs text-slate-500" :class="officialCell(row, 'yellowCards')" :title="officialTitle(row, 'yellowCards') ?? 'Tarjetas amarillas'">
            TA
            <input
              v-if="canEdit"
              v-model.number="row.yellowCards"
              type="number"
              min="0"
              max="2"
              class="input w-full px-1 py-1 text-center text-sm"
              :class="noSpin"
              :disabled="!row.played"
              :aria-label="`Amarillas de ${row.player.fullName}`"
            />
            <CardMarks v-else :yellow-cards="row.yellowCards" :red-card="false" />
          </label>
          <label class="flex flex-col items-center gap-1 rounded text-2xs text-slate-500" :class="officialCell(row, 'redCard')" :title="officialTitle(row, 'redCard') ?? 'Tarjeta roja'">
            TR
            <input v-if="canEdit" v-model="row.redCard" type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-danger" :disabled="!row.played" :aria-label="`Roja de ${row.player.fullName}`" />
            <CardIcon v-else-if="row.redCard" kind="red" />
            <span v-else class="text-sm text-slate-400">—</span>
          </label>
        </div>
        <button
          v-if="canEdit || hasNote(row)"
          type="button"
          class="mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-tap"
          :class="hasNote(row)
            ? 'border-accent-400/60 bg-accent-500/10 text-slate-800 hover:bg-accent-500/20'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-accent-400 hover:text-slate-800'"
          :disabled="canEdit && !row.played"
          :title="hasNote(row) ? row.notes ?? '' : 'Añadir una nota a su partido'"
          :aria-label="hasNote(row) ? `${canEdit ? 'Editar' : 'Leer'} la nota de ${row.player.fullName}` : `Añadir una nota a ${row.player.fullName}`"
          @click="emit('note', row)"
        >
          <Icon :icon="hasNote(row) ? (canEdit ? 'circle-check' : 'comment-dots') : 'plus'" class="shrink-0 text-[12px]" :class="hasNote(row) ? 'text-accent-400' : ''" />
          {{ hasNote(row) ? (canEdit ? 'Editar la nota' : 'Leer la nota') : 'Añadir nota' }}
        </button>
      </div>
    </template>
  </div>
</template>
