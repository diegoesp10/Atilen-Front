<script setup lang="ts">
import CardMarks from '@/components/sheet/CardMarks.vue';
import StarterMark from '@/components/sheet/StarterMark.vue';
import { videoActionsTitle } from '@/components/sheet/internalSheet';
import PlayerName from '@/components/players/PlayerName.vue';
import Badge from '@/components/ui/Badge.vue';
import CardIcon from '@/components/ui/CardIcon.vue';
import RatingBadge from '@/components/ui/RatingBadge.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { positionShortLabels } from '@/utils/format';
import { noSpin, numericColumns, useSheetCells, type SheetGridProps, type SheetSortKey } from './sheetGrid';
import { cannotPlay, hasNote, onPlayedChange, suspendedText, type Row } from './sheetRows';

/**
 * El acta en tabla, una fila por jugador: editable para quien la escribe (las casillas cambian las filas de la página) y
 * de solo lectura para el resto. Va dentro del FitBox de la página: apretada (tight) si con aire no cabe, y oculta
 * cuando ni así cabe y salen las fichas (stacked).
 */
const props = defineProps<SheetGridProps & { squadId: string }>();
const emit = defineEmits<{ sort: [key: SheetSortKey]; note: [row: Row] }>();

const { officialCell, officialTitle, dorsalTitle } = useSheetCells(props);
/** Para `v-bind` en `SortHeader`: si es la columna activa y en qué sentido. */
const state = (key: SheetSortKey) => ({ active: props.sortKey === key, desc: props.sortDesc });
const sortSheet = (key: SheetSortKey) => emit('sort', key);

const thCell = 'px-1 py-2 text-center uppercase tracking-wide group-data-[tight]/sheet:px-0.5 group-data-[tight]/sheet:text-2xs group-data-[tight]/sheet:tracking-normal';
const thNotes = thCell.replace('text-center', 'text-left');
const tdCell = 'px-1 py-1 text-center group-data-[tight]/sheet:px-0.5';
const tdRead = 'px-1 py-2 text-center group-data-[tight]/sheet:px-0.5';
const numberInput = `input w-12 px-1 py-1 text-center ${noSpin} group-data-[tight]/sheet:w-9 group-data-[tight]/sheet:px-0.5 group-data-[tight]/sheet:text-xs pointer-coarse:min-w-tap`;
// Con el dedo, cada casilla se marca en toda su etiqueta, de 44 × 44 px (la casilla sola no admite la zona de tap-target).
const tapBox = 'inline-flex cursor-pointer items-center justify-center align-middle pointer-coarse:min-w-tap';
</script>

<template>
  <table class="min-w-full text-sm group-data-[stacked]/sheet:hidden group-data-[tight]/sheet:text-xs">
    <thead class="bg-slate-50 text-xs text-slate-500">
      <tr v-if="canEdit">
        <SortHeader :class="thCell" label="Jugó" title="Jugó" v-bind="state('played')" @sort="sortSheet('played')" />
        <SortHeader :class="thCell" label="Dorsal" title="Dorsal del acta oficial del partido (no se cambia a mano)" v-bind="state('dorsal')" @sort="sortSheet('dorsal')" />
        <SortHeader class="px-2 py-2 text-left group-data-[tight]/sheet:px-1" label="Jugador" v-bind="state('player')" @sort="sortSheet('player')" />
        <SortHeader :class="thCell" label="Tit" title="Titular" v-bind="state('started')" @sort="sortSheet('started')" />
        <SortHeader :class="thCell" label="Min" title="Minutos" v-bind="state('minutes')" @sort="sortSheet('minutes')" />
        <SortHeader
          v-for="column in numericColumns"
          :key="column.key"
          :class="thCell"
          :label="column.label"
          :title="column.title"
          v-bind="state(column.key)"
          @sort="sortSheet(column.key)"
        />
        <SortHeader :class="thCell" label="TA" title="Tarjetas amarillas" v-bind="state('yellowCards')" @sort="sortSheet('yellowCards')" />
        <SortHeader :class="thCell" label="TR" title="Tarjeta roja" v-bind="state('redCard')" @sort="sortSheet('redCard')" />
        <SortHeader :class="thCell" label="Nota" title="Nota calculada con los datos al guardar" v-bind="state('rating')" @sort="sortSheet('rating')" />
        <th :class="thNotes" title="Notas del técnico sobre su partido">Notas</th>
      </tr>
      <tr v-else>
        <SortHeader class="px-2 py-2 text-left group-data-[tight]/sheet:px-1" label="Jugador" v-bind="state('player')" @sort="sortSheet('player')" />
        <SortHeader class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5" label="Tit" title="Titular" v-bind="state('started')" @sort="sortSheet('started')" />
        <SortHeader class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5" label="Min" title="Minutos" v-bind="state('minutes')" @sort="sortSheet('minutes')" />
        <SortHeader
          v-for="column in numericColumns"
          :key="column.key"
          class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5"
          :label="column.label"
          :title="column.title"
          v-bind="state(column.key)"
          @sort="sortSheet(column.key)"
        />
        <SortHeader class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5" label="TA" title="Tarjetas amarillas" v-bind="state('yellowCards')" @sort="sortSheet('yellowCards')" />
        <SortHeader class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5" label="TR" title="Tarjeta roja" v-bind="state('redCard')" @sort="sortSheet('redCard')" />
        <SortHeader class="px-1 py-2 text-center group-data-[tight]/sheet:px-0.5" label="Nota" title="Nota calculada con los datos al guardar" v-bind="state('rating')" @sort="sortSheet('rating')" />
        <th :class="thNotes" title="Notas del técnico sobre su partido">Notas</th>
      </tr>
    </thead>

    <template v-if="canEdit">
    <tbody v-for="group in groups" :key="group.key" class="divide-y divide-slate-100">
      <tr v-if="group.label">
        <td :colspan="numericColumns.length + 9" class="bg-surface-2 px-3 py-1.5 font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          {{ group.label }} · {{ group.rows.filter((r) => r.played).length }} de {{ group.rows.length }} en el acta
          <RouterLink v-if="group.key === 'none'" :to="{ name: 'squad', params: { squadId } }" class="ml-2 normal-case tracking-normal text-warning hover:underline">
            La federación no la publica: pónsela en Jugadores
          </RouterLink>
        </td>
      </tr>
      <tr v-for="row in group.rows" :key="row.squadPlayerId" :class="row.played ? (row.started ? '' : 'bg-slate-500/[0.06]') : 'text-slate-400'">
        <td :class="[tdCell, officialCell(row, 'played'), row.played && row.started ? 'shadow-[inset_3px_0_0_var(--color-starter-solid)]' : '']" :title="officialTitle(row, 'played')">
          <label :class="tapBox">
            <input
              v-model="row.played"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-accent-400 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="cannotPlay(row)"
              :title="cannotPlay(row) ? `${suspendedText(row)}: no puede salir en el acta como que jugó` : undefined"
              :aria-label="`${row.player.fullName} jugó`"
              @change="onPlayedChange(row)"
            />
          </label>
        </td>
        <td :class="tdCell" class="tabular-nums" :title="dorsalTitle(row)">
          <span :class="row.officialShirt !== null ? 'font-semibold text-slate-700' : 'text-slate-400'">{{ row.officialShirt ?? '—' }}</span>
        </td>
        <td class="min-w-[10rem] px-2 py-1 group-data-[tight]/sheet:min-w-[8rem] group-data-[tight]/sheet:px-1">
          <PlayerName :name="row.player.fullName" :photo-url="row.player.photoUrl" class="font-medium" :class="row.played ? 'text-slate-800' : ''" />
          <span v-if="row.player.position" class="ml-1 text-xs text-slate-400">{{ positionShortLabels[row.player.position] }}</span>
          <Badge v-if="row.suspended" tone="red" class="ml-1.5" :title="`${suspendedText(row)}: no puede salir en el acta como que jugó`">
            <Icon icon="ban" class="hidden h-2.5 w-2.5 group-data-[tight]/sheet:block" /><span class="group-data-[tight]/sheet:sr-only">Sancionado</span>
          </Badge>
          <Badge v-else-if="hasCallUp && !row.called" tone="amber" class="ml-1.5" title="No iba en la convocatoria: se ha añadido al acta">
            <Icon icon="plus" class="hidden h-2.5 w-2.5 group-data-[tight]/sheet:block" /><span class="group-data-[tight]/sheet:sr-only">Fuera de la convocatoria</span>
          </Badge>
          <button
            v-if="hasNote(row)"
            type="button"
            class="tap-target ml-1.5 text-accent-400 hover:text-accent-500"
            :title="`Tiene nota: ${row.notes}`"
            :aria-label="`Ver la nota de ${row.player.fullName}`"
            @click="emit('note', row)"
          ><Icon icon="comment-dots" class="text-[12px]" /></button>
        </td>
        <td :class="[tdCell, officialCell(row, 'started')]" :title="officialTitle(row, 'started')">
          <label :class="tapBox"><input v-model="row.started" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-accent-400" :disabled="!row.played" aria-label="Titular" /></label>
        </td>
        <td :class="[tdCell, officialCell(row, 'minutesPlayed')]" :title="officialTitle(row, 'minutesPlayed')">
          <input v-model.number="row.minutesPlayed" type="number" min="0" max="120" :class="numberInput" :disabled="!row.played" aria-label="Minutos" />
        </td>
        <td
          v-for="column in numericColumns"
          :key="column.key"
          :class="[tdCell, column.key === 'goals' ? officialCell(row, 'goals') : '']"
          :title="column.key === 'goals' ? officialTitle(row, 'goals') : undefined"
        >
          <input v-model.number="row[column.key]" type="number" min="0" :class="numberInput" :disabled="!row.played" :aria-label="column.title" />
        </td>
        <td :class="[tdCell, officialCell(row, 'yellowCards')]" :title="officialTitle(row, 'yellowCards')">
          <input v-model.number="row.yellowCards" type="number" min="0" max="2" :class="numberInput" :disabled="!row.played" aria-label="Amarillas" />
        </td>
        <td :class="[tdCell, officialCell(row, 'redCard')]" :title="officialTitle(row, 'redCard')">
          <label :class="tapBox"><input v-model="row.redCard" type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-danger" :disabled="!row.played" aria-label="Roja" /></label>
        </td>
        <td :class="tdCell" class="whitespace-nowrap">
          <RatingBadge v-if="row.played" :rating="row.rating" size="sm" :empty-title="pendingRatingTitle" />
          <Icon v-if="row.played && row.actionsFromVideo" icon="video" class="ml-1 text-2xs text-warning" :title="videoActionsTitle" />
        </td>
        <td class="px-2 py-1 group-data-[tight]/sheet:px-1">
          <button
            type="button"
            class="tap-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 group-data-[tight]/sheet:px-1.5"
            :class="hasNote(row)
              ? 'border-line bg-surface-2 text-slate-800 hover:border-accent-400'
              : 'border-dashed border-slate-300 text-slate-500 hover:border-accent-400 hover:text-slate-800'"
            :disabled="!row.played"
            :title="hasNote(row) ? row.notes ?? '' : 'Añadir una nota a su partido'"
            :aria-label="hasNote(row) ? `Editar la nota de ${row.player.fullName}` : `Añadir una nota a ${row.player.fullName}`"
            @click="emit('note', row)"
          >
            <Icon :icon="hasNote(row) ? 'circle-check' : 'plus'" class="shrink-0 text-[12px]" :class="hasNote(row) ? 'text-accent-400' : ''" />
            <span class="group-data-[tight]/sheet:sr-only">{{ hasNote(row) ? 'Editar la nota' : 'Añadir nota' }}</span>
          </button>
        </td>
      </tr>
    </tbody>
    </template>

    <template v-else>
    <tbody v-for="group in groups" :key="group.key" class="divide-y divide-slate-100">
      <tr v-if="group.label">
        <td :colspan="numericColumns.length + 7" class="bg-surface-2 px-3 py-1.5 font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
          {{ group.label }} · {{ group.rows.length }}
        </td>
      </tr>
      <tr v-for="row in group.rows" :key="row.squadPlayerId" :class="row.started ? '' : 'bg-slate-500/[0.06]'">
        <td class="min-w-[10rem] px-2 py-2 group-data-[tight]/sheet:min-w-[8rem] group-data-[tight]/sheet:px-1" :class="row.started ? 'shadow-[inset_3px_0_0_var(--color-starter-solid)]' : ''">
          <PlayerName :name="row.player.fullName" :photo-url="row.player.photoUrl" class="font-medium text-slate-800" />
          <span v-if="row.player.position" class="ml-1 text-xs text-slate-400">{{ positionShortLabels[row.player.position] }}</span>
          <Icon v-if="hasNote(row)" icon="comment-dots" class="ml-1.5 text-[12px] text-accent-400" :title="`Tiene nota: ${row.notes}`" />
        </td>
        <td :class="tdRead"><StarterMark :started="row.started" /></td>
        <td :class="tdRead" class="tabular-nums">{{ row.minutesPlayed }}</td>
        <td v-for="column in numericColumns" :key="column.key" :class="tdRead" class="tabular-nums">{{ row[column.key] }}</td>
        <td :class="tdRead"><CardMarks :yellow-cards="row.yellowCards" :red-card="false" /></td>
        <td :class="tdRead"><CardIcon v-if="row.redCard" kind="red" /></td>
        <td :class="tdRead" class="whitespace-nowrap">
          <RatingBadge :rating="row.rating" size="sm" :empty-title="pendingRatingTitle" />
          <Icon v-if="row.actionsFromVideo" icon="video" class="ml-1 text-2xs text-warning" :title="videoActionsTitle" />
        </td>
        <td class="px-2 py-2 group-data-[tight]/sheet:px-1">
          <button
            v-if="hasNote(row)"
            type="button"
            class="tap-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface-2 px-2 py-1 text-left text-xs text-slate-800 hover:border-accent-400 group-data-[tight]/sheet:px-1.5"
            :title="row.notes ?? ''"
            :aria-label="`Leer la nota de ${row.player.fullName}`"
            @click="emit('note', row)"
          >
            <Icon icon="comment-dots" class="shrink-0 text-[12px] text-accent-400" />
            <span class="group-data-[tight]/sheet:sr-only">Leer la nota</span>
          </button>
        </td>
      </tr>
    </tbody>
    </template>
  </table>
</template>
