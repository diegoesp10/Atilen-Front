<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';
import type { VideoStorageCheckDto } from '@/types/api';
import { formatBytes, formatDate, formatKickoff } from '@/utils/format';
import { useStorageCheck } from './useStorageCheck';

/**
 * «Revisión del almacén»: archivos sin vídeo (sobrantes, que se pueden borrar pasadas 24 horas) y vídeos cuyo archivo
 * falta. La última revisión va en v-model: la página saca de ella dónde se guardan si aún no ha cargado los vídeos.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();
const check = defineModel<VideoStorageCheckDto | null>('check', { required: true });

const { checking, checkError, selected, deleting, deletedNote, runCheck, deletable, allSelected, selectedBytes, toggle, toggleAll, deleteSelected } =
  useStorageCheck(() => props.token, check, () => emit('unauthorized'));
</script>

<template>
  <section class="card space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-semibold text-slate-900">Revisión del almacén</h2>
        <p class="text-xs text-slate-500">
          Cruza lo que hay guardado con los vídeos de la web: archivos sin vídeo (de vídeos eliminados cuyo archivo no se pudo quitar,
          originales que quedaron tras comprimir o compresiones cortadas) y vídeos cuyo archivo falta. Recorre el almacén entero.
        </p>
      </div>
      <button v-busy="checking" type="button" class="btn-secondary btn-sm" :disabled="checking || deleting" @click="runCheck">
        <Icon icon="magnifying-glass" class="mr-1.5 h-3 w-3" />{{ check ? 'Revisar otra vez' : 'Revisar' }}
      </button>
    </div>

    <Alert v-if="checkError" kind="error">{{ checkError }}</Alert>
    <Alert v-if="deletedNote" kind="success">{{ deletedNote }}</Alert>

    <template v-if="check">
      <p class="text-xs text-slate-500">
        Revisado el {{ formatKickoff(check.checkedAt) }}: {{ check.files }} {{ check.files === 1 ? 'archivo' : 'archivos' }} ({{ formatBytes(check.filesBytes) }}).
      </p>

      <div v-if="check.orphans.length === 0 && check.missing.length === 0" class="flex items-center gap-2 text-sm text-success">
        <Icon icon="circle-check" class="h-4 w-4" />Todo cuadra: cada archivo tiene su vídeo y cada vídeo su archivo.
      </div>

      <div v-if="check.orphans.length" class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-slate-900">
            Sin vídeo · {{ check.orphans.length }} ({{ formatBytes(check.orphanBytes) }})
          </h3>
          <div class="flex flex-wrap items-center gap-2">
            <label v-if="deletable.length" class="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <input type="checkbox" :checked="allSelected" @change="toggleAll" />Todos los que se pueden borrar
            </label>
            <button v-busy="deleting" type="button" class="btn-ghost-danger btn-sm" :disabled="selected.size === 0 || deleting" @click="deleteSelected">
              <Icon icon="trash" class="mr-1.5 h-3 w-3" />Borrar<template v-if="selected.size"> {{ selected.size }} ({{ formatBytes(selectedBytes) }})</template>
            </button>
          </div>
        </div>
        <ul class="divide-y divide-slate-100 text-sm">
          <li v-for="o in check.orphans" :key="o.key" class="flex items-start gap-2 py-2">
            <input
              type="checkbox"
              class="mt-1"
              :checked="selected.has(o.key)"
              :disabled="!o.canDelete"
              :aria-label="`Seleccionar ${o.key}`"
              @change="toggle(o.key)"
            />
            <div class="min-w-0 flex-1">
              <code class="break-all font-figures text-xs text-slate-700">{{ o.key }}</code>
              <p class="text-xs text-slate-500">
                {{ formatBytes(o.sizeBytes) }} · {{ formatKickoff(o.lastModified) }}<template v-if="!o.canDelete"> · de las últimas 24 horas: puede ser una compresión o una subida que está acabando</template>
              </p>
            </div>
          </li>
        </ul>
      </div>

      <div v-if="check.missing.length" class="space-y-2">
        <h3 class="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <Icon icon="triangle-exclamation" class="h-3.5 w-3.5 text-warning" />Vídeos sin archivo · {{ check.missing.length }}
        </h3>
        <p class="text-xs text-slate-500">No se pueden ver ni descargar. Si el archivo se movió a mano, vuelve a ponerlo con la misma ruta.</p>
        <ul class="divide-y divide-slate-100 text-sm">
          <li v-for="m in check.missing" :key="m.videoId" class="py-2">
            <p class="break-words text-slate-900">{{ m.title }}</p>
            <p class="text-xs text-slate-500">Subido el {{ formatDate(m.uploadedAt) }} · <code class="break-all font-figures">{{ m.storageKey }}</code></p>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>
