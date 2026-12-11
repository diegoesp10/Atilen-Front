<script setup lang="ts">
import type { AppointmentDto } from '@/types/api';
import { formatDate } from '@/utils/format';

/**
 * La validez de un nombramiento: de cuándo a cuándo y su temporada o, mientras se cambia, la fecha de fin. Va en su
 * columna de «Nombramientos» y, en el móvil, debajo del técnico (AppointmentsTable): ahí la columna no se ve y la fecha
 * que se está cambiando tiene que verse igual. `fill`: la casilla ocupa lo que deje la celda, hasta su ancho de siempre,
 * sin ensancharla: va en una caja `w-0 min-w-full`, que no cuenta para el ancho mínimo de la tabla (la casilla de fecha
 * sola pedía 123 px y la tabla se desplazaba de lado a 280 px).
 */
defineProps<{ appointment: AppointmentDto; editing: boolean; fill?: boolean }>();
const validUntil = defineModel<string>({ required: true });
</script>

<template>
  <div v-if="editing" :class="fill ? 'w-0 min-w-full' : ''">
    <input v-model="validUntil" type="date" class="input min-w-0 px-2 py-1" :class="fill ? 'w-full max-w-40' : 'w-40'" aria-label="Válido hasta" />
  </div>
  <div v-else>
    <p>{{ formatDate(appointment.validFrom) }} → {{ formatDate(appointment.validUntil) }}</p>
    <p class="text-xs text-slate-500">{{ appointment.seasonLabel }}</p>
  </div>
</template>
