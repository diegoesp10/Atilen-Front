<script setup lang="ts">
import type { MomentKind, VideoMoment } from '@/components/sheet/videoMoments';
import Badge from '@/components/ui/Badge.vue';
import type { VideoTeamField } from '@/types/api';
import { isTicked, outcomeOf, proposes, sameAsSheet, type RowOutcome, type TeamRow, type TickedFields } from './videoProposal';

/** «Datos del equipo»: lo que propone el vídeo frente a lo que tiene el acta, cada dato con su casilla para volcarlo. */
const props = defineProps<{
  rows: TeamRow[];
  canManage: boolean;
  /** Cuántas partes se han sumado (las que tienen ya su equipo elegido). */
  partsCount: number;
  teamName: string;
  ticked: TickedFields;
  /** Las jugadas de los dos equipos en el vídeo, para verlas todas o las de un dato. */
  moments: VideoMoment[];
}>();
const emit = defineEmits<{ tick: [field: VideoTeamField, checked: boolean]; watch: [kind: MomentKind | null] }>();

const teamMomentCount = (kind: MomentKind) => props.moments.filter((m) => m.kinds.includes(kind)).length;

// Qué pasa al volcar cada fila: en su columna desde 640 px; en el móvil, debajo del nombre del dato (la tabla cabe sin desplazar).
const outcomeTexts: Record<Exclude<RowOutcome, 'unseen'>, string> = {
  same: 'Ya coincide con el acta',
  overwrites: 'Cambia lo apuntado',
  fills: 'Rellena lo que falta',
};
const outcomeTones: Record<RowOutcome, string> = { unseen: 'text-slate-400', same: 'text-slate-500', overwrites: 'text-warning', fills: 'text-success' };
function outcomeText(row: TeamRow): string {
  const outcome = outcomeOf(row);
  return outcome === 'unseen' ? (row.note ?? 'El vídeo no lo ha visto') : outcomeTexts[outcome];
}
</script>

<template>
  <div class="mt-5 border-t border-slate-100 pt-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-semibold text-slate-900">Datos del equipo</h3>
      <button v-if="moments.length > 0" type="button" class="btn-secondary btn-sm" @click="emit('watch', null)">
        <Icon icon="video" class="h-3 w-3" />Ver las jugadas en el vídeo
      </button>
    </div>
    <p class="text-xs text-slate-500">
      <template v-if="partsCount > 1">Sumadas las {{ partsCount }} partes. </template>
      Marca los que quieras llevar al acta. Una falta sale cuando el juego se para con el balón en el campo y el rival tenía a alguien a menos de 5 m
      del que llevaba el balón (la recibe él; la comete el rival más cercano), y un fuera de juego cuando además saca el otro equipo desde donde
      estaba el atacante adelantado: salen de menos, nunca de más. Las tarjetas no salen del vídeo.
    </p>
    <div class="mt-3 overflow-x-auto">
      <table class="w-full text-sm sm:min-w-[36rem]">
        <thead class="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th v-if="canManage" class="w-10 px-1 py-2 text-center sm:px-2" scope="col"><span class="sr-only">Aceptar</span></th>
            <th class="px-1 py-2 text-left sm:px-2" scope="col">Dato</th>
            <th class="px-1 py-2 text-center sm:px-2" scope="col">Vídeo<span class="block text-2xs font-normal normal-case tracking-normal text-slate-400">{{ teamName }} · rival</span></th>
            <th class="px-1 py-2 text-center sm:px-2" scope="col">Acta ahora<span class="block text-2xs font-normal normal-case tracking-normal text-slate-400">{{ teamName }} · rival</span></th>
            <th class="col-sm px-1 py-2 text-left sm:px-2" scope="col"><span class="sr-only">Qué pasa al volcar</span></th>
            <th class="px-1 py-2 text-right sm:px-2" scope="col"><span class="sr-only">Ver en el vídeo</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="row in rows" :key="row.field" :class="proposes(row) ? '' : 'text-slate-400'">
            <td v-if="canManage" class="px-1 py-1.5 text-center sm:px-2">
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-accent-400"
                :checked="isTicked(row, ticked)"
                :disabled="!proposes(row) || sameAsSheet(row)"
                :aria-label="`Llevar al acta: ${row.label}`"
                @change="emit('tick', row.field, ($event.target as HTMLInputElement).checked)"
              />
            </td>
            <!-- Por debajo de 360 px, el dato en letra pequeña: «cometidas» es lo que marca el ancho de la columna. -->
            <td class="px-1 py-1.5 font-medium max-[360px]:text-xs sm:px-2" :class="proposes(row) ? 'text-slate-700' : ''">
              {{ row.label }}
              <span class="block text-2xs font-normal sm:hidden" :class="outcomeTones[outcomeOf(row)]">{{ outcomeText(row) }}</span>
            </td>
            <td class="px-1 py-1.5 text-center font-figures tabular-nums sm:px-2">
              <span class="font-semibold" :class="proposes(row) ? 'text-slate-900' : ''">{{ row.video[0] ?? '—' }}</span>
              <span class="mx-0.5 text-slate-400 sm:mx-1.5">·</span>{{ row.video[1] ?? '—' }}
            </td>
            <td class="px-1 py-1.5 text-center font-figures tabular-nums text-slate-500 sm:px-2">{{ row.current[0] ?? '—' }}<span class="mx-0.5 text-slate-400 sm:mx-1.5">·</span>{{ row.current[1] ?? '—' }}</td>
            <td class="col-sm px-1 py-1.5 text-xs sm:px-2">
              <Badge v-if="outcomeOf(row) === 'overwrites'" tone="amber">{{ outcomeText(row) }}</Badge>
              <span v-else :class="outcomeTones[outcomeOf(row)]">{{ outcomeText(row) }}</span>
            </td>
            <td class="py-1.5 ps-1 pe-2.5 text-right sm:px-2">
              <button
                v-if="row.kind && teamMomentCount(row.kind) > 0"
                type="button"
                class="btn-ghost btn-sm whitespace-nowrap px-2 py-0.5 max-sm:min-w-0"
                :title="`Ver en el vídeo: ${row.label.toLowerCase()} de los dos equipos`"
                @click="emit('watch', row.kind)"
              >
                <Icon icon="play" class="h-2.5 w-2.5" /><span class="max-sm:sr-only">Ver</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
