<script setup lang="ts">
import type { MomentKind, VideoMoment } from '@/components/sheet/videoMoments';
import Badge from '@/components/ui/Badge.vue';
import type { VideoTeamField } from '@/types/api';
import { isTicked, overwrites, proposes, sameAsSheet, type TeamRow, type TickedFields } from './videoProposal';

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
      <table class="w-full min-w-[36rem] text-sm">
        <thead class="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th v-if="canManage" class="w-10 px-2 py-2 text-center" scope="col"><span class="sr-only">Aceptar</span></th>
            <th class="px-2 py-2 text-left" scope="col">Dato</th>
            <th class="px-2 py-2 text-center" scope="col">Vídeo<span class="block text-2xs font-normal normal-case tracking-normal text-slate-400">{{ teamName }} · rival</span></th>
            <th class="px-2 py-2 text-center" scope="col">Acta ahora<span class="block text-2xs font-normal normal-case tracking-normal text-slate-400">{{ teamName }} · rival</span></th>
            <th class="px-2 py-2 text-left" scope="col"><span class="sr-only">Qué pasa al volcar</span></th>
            <th class="px-2 py-2 text-right" scope="col"><span class="sr-only">Ver en el vídeo</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="row in rows" :key="row.field" :class="proposes(row) ? '' : 'text-slate-400'">
            <td v-if="canManage" class="px-2 py-1.5 text-center">
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-accent-400"
                :checked="isTicked(row, ticked)"
                :disabled="!proposes(row) || sameAsSheet(row)"
                :aria-label="`Llevar al acta: ${row.label}`"
                @change="emit('tick', row.field, ($event.target as HTMLInputElement).checked)"
              />
            </td>
            <td class="px-2 py-1.5 font-medium" :class="proposes(row) ? 'text-slate-700' : ''">{{ row.label }}</td>
            <td class="px-2 py-1.5 text-center font-figures tabular-nums">
              <span class="font-semibold" :class="proposes(row) ? 'text-slate-900' : ''">{{ row.video[0] ?? '—' }}</span>
              <span class="mx-1.5 text-slate-400">·</span>{{ row.video[1] ?? '—' }}
            </td>
            <td class="px-2 py-1.5 text-center font-figures tabular-nums text-slate-500">{{ row.current[0] ?? '—' }}<span class="mx-1.5 text-slate-400">·</span>{{ row.current[1] ?? '—' }}</td>
            <td class="px-2 py-1.5 text-xs">
              <span v-if="!proposes(row)" class="text-slate-400">{{ row.note ?? 'El vídeo no lo ha visto' }}</span>
              <span v-else-if="sameAsSheet(row)" class="text-slate-500">Ya coincide con el acta</span>
              <Badge v-else-if="overwrites(row)" tone="amber">Cambia lo apuntado</Badge>
              <span v-else class="text-success">Rellena lo que falta</span>
            </td>
            <td class="px-2 py-1.5 text-right">
              <button
                v-if="row.kind && teamMomentCount(row.kind) > 0"
                type="button"
                class="btn-ghost btn-sm whitespace-nowrap px-2 py-0.5"
                :title="`Ver en el vídeo: ${row.label.toLowerCase()} de los dos equipos`"
                @click="emit('watch', row.kind)"
              >
                <Icon icon="play" class="h-2.5 w-2.5" />Ver
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
