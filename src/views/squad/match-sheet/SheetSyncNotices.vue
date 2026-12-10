<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';
import { formatKickoff } from '@/utils/format';
import type { SheetConflict } from './sheetMerge';

/**
 * Cómo va el acta interna respecto al servidor: lo que había escrito en este móvil sin guardar, lo que espera cobertura
 * para salir y las líneas que otro ha guardado mientras tanto, con las dos versiones para elegir cuál se queda.
 */
defineProps<{
  recoveredAt: string | null;
  pending: boolean;
  offline: boolean;
  saving: boolean;
  conflicts: SheetConflict[];
  /** Cuándo se guardó lo que hay ahora en cada línea, por jugador. */
  savedAt: Record<string, string>;
}>();
const emit = defineEmits<{ discard: []; retry: []; keepMine: [id: string]; takeSaved: [id: string] }>();
</script>

<template>
  <Alert v-if="conflicts.length > 0" kind="warning" class="mb-3">
    <p>
      <strong>Mientras tanto se ha guardado otra versión de {{ conflicts.length === 1 ? 'una línea' : `${conflicts.length} líneas` }}</strong>
      que también habías cambiado aquí. Elige en cada una qué se queda y vuelve a pulsar «Guardar acta»; lo demás que cambiaste
      sigue en la tabla.
    </p>
    <ul class="mt-3 space-y-3">
      <li v-for="conflict in conflicts" :key="conflict.row.squadPlayerId" class="rounded-lg border border-warning-line bg-surface p-3 text-slate-700">
        <p class="font-semibold text-slate-900">
          {{ conflict.row.player.fullName }}
          <span v-if="savedAt[conflict.row.squadPlayerId]" class="text-xs font-normal text-slate-500">· guardada el {{ formatKickoff(savedAt[conflict.row.squadPlayerId]) }}</span>
        </p>
        <table class="mt-2 w-full max-w-md text-xs">
          <thead>
            <tr class="text-left text-slate-500">
              <th class="py-1 pr-3 font-medium">Dato</th>
              <th class="py-1 pr-3 font-medium">Lo tuyo</th>
              <th class="py-1 font-medium">Lo guardado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in conflict.fields" :key="item.field" class="border-t border-slate-100">
              <td class="py-1 pr-3">{{ item.label }}</td>
              <td class="break-words py-1 pr-3 font-semibold">{{ item.mine }}</td>
              <td class="break-words py-1">{{ item.theirs }}</td>
            </tr>
          </tbody>
        </table>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" class="btn-secondary btn-sm" @click="emit('keepMine', conflict.row.squadPlayerId)">Quedarme con lo mío</button>
          <button type="button" class="btn-ghost btn-sm" @click="emit('takeSaved', conflict.row.squadPlayerId)">Usar lo guardado</button>
        </div>
      </li>
    </ul>
  </Alert>

  <Alert v-else-if="pending && !saving" :kind="offline ? 'warning' : 'info'" class="mb-3">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p v-if="offline">
        <strong>Sin conexión:</strong> el acta está guardada en este móvil y se enviará sola en cuanto haya cobertura, también si
        cierras la página y la vuelves a abrir aquí.
      </p>
      <p v-else>El acta todavía no ha llegado a Atilen: se vuelve a intentar sola en unos segundos.</p>
      <button type="button" class="btn-secondary btn-sm" @click="emit('retry')">Enviar ahora</button>
    </div>
  </Alert>

  <Alert v-else-if="recoveredAt" kind="info" class="mb-3">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p>Lo que escribiste en este móvil el {{ formatKickoff(recoveredAt) }} sin guardar sigue en la tabla: revísalo y pulsa «Guardar acta».</p>
      <button type="button" class="btn-ghost btn-sm" @click="emit('discard')">Descartarlo</button>
    </div>
  </Alert>
</template>
