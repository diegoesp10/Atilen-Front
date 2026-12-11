<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import type { AppointmentDto } from '@/types/api';
import { appointmentStatusLabels, appointmentStatusTone, formatKickoff } from '@/utils/format';

/**
 * El estado de un nombramiento: su etiqueta y, debajo, el código por canjear (con «Copiar») o cuándo se canjeó. Va en
 * su columna de «Nombramientos» y, en el móvil, debajo del técnico (AppointmentsTable).
 */
defineProps<{ appointment: AppointmentDto; copied: boolean }>();
defineEmits<{ copy: [] }>();
</script>

<template>
  <div>
    <Badge :tone="appointmentStatusTone(appointment.status)">{{ appointmentStatusLabels[appointment.status] }}</Badge>
    <!-- El código y «Copiar» bajan de línea antes que ensanchar la tabla en el móvil más estrecho. -->
    <div v-if="appointment.accessCode" class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
      <span class="font-mono text-sm tracking-widest text-slate-800">{{ appointment.accessCode }}</span>
      <button type="button" class="btn-ghost btn-sm px-2 py-0.5" @click="$emit('copy')">{{ copied ? '✓' : 'Copiar' }}</button>
    </div>
    <p v-else-if="appointment.redeemedAt" class="mt-1 text-xs text-slate-500">Canjeado el {{ formatKickoff(appointment.redeemedAt) }}</p>
  </div>
</template>
