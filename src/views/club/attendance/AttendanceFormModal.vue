<script setup lang="ts">
import { toRef } from 'vue';
import Alert from '@/components/ui/Alert.vue';
import Modal from '@/components/ui/Modal.vue';
import type { ClubAttendanceDto, MatchAttendanceDto } from '@/types/attendance';
import { formatKickoff, formatMoney } from '@/utils/format';
import { fixture, lineAmount, lineInvalid, MAX_TICKET_TYPES, number } from './clubAttendance';
import { useAttendanceForm } from './useAttendanceForm';

/** Apuntar o corregir a mano la taquilla de un partido: personas sin entrada, entradas de cada tipo y notas. */
const props = defineProps<{
  /** El partido que se apunta o corrige; sin él, la ventana está cerrada. */
  editing: MatchAttendanceDto | null;
  /** Los tipos de la última taquilla, que se proponen en un partido sin entradas preparadas. */
  lastTickets: ClubAttendanceDto['lastTickets'];
  currency: string;
}>();
const emit = defineEmits<{ close: []; changed: [row: MatchAttendanceDto, notice: string]; reload: [] }>();

const money = (cents: number) => formatMoney(cents, props.currency);
const { form, formError, formStale, busy, addLine, formTotals, freeInvalid, save, remove } = useAttendanceForm(
  toRef(props, 'editing'),
  toRef(props, 'lastTickets'),
  (row, notice) => emit('changed', row, notice),
);
</script>

<template>
  <Modal :open="editing !== null" :title="editing ? `Taquilla · ${fixture(editing)}` : 'Taquilla'" size="lg" @close="emit('close')">
    <form v-if="editing" id="attendance-form" class="space-y-4" novalidate @submit.prevent="save">
      <p class="text-xs text-slate-500">{{ formatKickoff(editing.match.kickoffAt) }} · {{ editing.teamName }} en casa</p>
      <p v-if="editing.recorded" class="text-sm text-slate-600">
        Escribe las cifras buenas: lo contado en la puerta ya está dentro. Si mientras corriges llega algo de la puerta, te
        avisamos antes de guardar.
      </p>
      <p v-else class="text-sm text-slate-600">
        Apunta cuántas personas entraron sin entrada y las entradas vendidas de cada tipo (por ejemplo, las contadas en papel).
      </p>
      <Alert v-if="formError" kind="error">
        {{ formError }}
        <button v-if="formStale" type="button" class="mt-1 block font-medium underline" @click="emit('reload')">Cargar las cifras al día</button>
      </Alert>

      <label class="block max-w-xs">
        <span class="label">Personas sin entrada</span>
        <input v-model="form.free" type="text" inputmode="numeric" class="input w-full tabular-nums" :aria-invalid="freeInvalid" placeholder="0" />
        <span class="mt-1 block text-xs text-slate-500">Socios, invitados, niños que no pagan...</span>
      </label>

      <fieldset>
        <legend class="label">Entradas</legend>
        <ul class="space-y-3">
          <li v-for="(line, index) in form.lines" :key="line.key" class="@container rounded-lg border border-line p-3">
            <div class="grid grid-cols-2 items-end gap-2 @lg:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_auto]">
              <label class="col-span-2 min-w-0 @lg:col-span-1">
                <span class="label">Tipo de entrada</span>
                <input v-model="line.name" type="text" maxlength="60" class="input w-full" :aria-invalid="lineInvalid(line).name" placeholder="General, socios, niños..." />
              </label>
              <label class="min-w-0">
                <span class="label">Precio (€)</span>
                <input v-model="line.price" type="text" inputmode="decimal" class="input w-full tabular-nums" :aria-invalid="lineInvalid(line).price" placeholder="0" />
              </label>
              <label class="min-w-0">
                <span class="label">Vendidas</span>
                <input v-model="line.sold" type="text" inputmode="numeric" class="input w-full tabular-nums" :aria-invalid="lineInvalid(line).sold" placeholder="0" />
              </label>
              <button type="button" class="btn-ghost-danger btn-sm col-span-2 justify-self-end @lg:col-span-1 @lg:mb-1" :aria-label="`Quitar ${line.name || `la línea ${index + 1}`}`" @click="form.lines.splice(index, 1)">
                <Icon icon="trash" class="h-3 w-3" /><span class="ml-1.5 @lg:sr-only">Quitar</span>
              </button>
            </div>
            <p class="mt-1.5 text-right text-xs tabular-nums text-slate-500">
              {{ lineAmount(line) !== null ? money(lineAmount(line) ?? 0) : '—' }}
            </p>
          </li>
        </ul>
        <button v-if="form.lines.length < MAX_TICKET_TYPES" type="button" class="btn-ghost btn-sm mt-2" @click="addLine">
          <Icon icon="plus" class="mr-1.5 h-3 w-3" />Añadir tipo de entrada
        </button>
        <p class="mt-2 text-sm text-slate-700">
          <span class="font-semibold tabular-nums">{{ number(formTotals.people) }}</span> personas ·
          <span class="font-semibold tabular-nums">{{ number(formTotals.tickets) }}</span> entradas ·
          <span class="font-semibold tabular-nums">{{ money(formTotals.revenue) }}</span>
        </p>
      </fieldset>

      <label class="block">
        <span class="label">Notas</span>
        <textarea v-model="form.notes" rows="2" maxlength="500" class="input w-full" placeholder="Lluvia, partido de feria, entradas regaladas..." />
      </label>
    </form>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <button v-if="editing?.recorded" type="button" class="btn-ghost-danger mr-auto" :disabled="busy" @click="remove">Borrar</button>
        <button type="button" class="btn-ghost" :disabled="busy" @click="emit('close')">Cancelar</button>
        <button v-busy="busy" type="submit" form="attendance-form" class="btn-primary" :disabled="busy">Guardar</button>
      </div>
    </template>
  </Modal>
</template>
