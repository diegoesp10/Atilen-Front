<script setup lang="ts">
import { computed, ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Badge from '@/components/ui/Badge.vue';
import type { CoachQualificationDto } from '@/types/api';
import { formatBytes } from '@/utils/format';
import { documentIcon, openPrivateFile } from '@/utils/privateFile';
import { kindIcon, qualificationPeriod } from './qualificationOptions';

/**
 * Una titulación en el perfil, como una línea de currículum: qué es, dónde y cuándo, y el documento si se puede abrir.
 * Su dueño ve además quién la ve y la cambia desde aquí.
 */
const props = defineProps<{ qualification: CoachQualificationDto; isMe: boolean }>();
const emit = defineEmits<{ edit: [] }>();

const error = ref<string | null>(null);
const period = computed(() => qualificationPeriod(props.qualification));
const subtitle = computed(() => [props.qualification.kindLabel, props.qualification.institution].filter(Boolean).join(' · '));

async function open(download = false) {
  const document = props.qualification.document;
  if (!document) return;
  error.value = null;
  try {
    await openPrivateFile(() => api.coaches.qualificationDocumentFile(document), document, download);
  } catch (e) {
    error.value = errorMessage(e);
  }
}
</script>

<template>
  <li class="flex items-start gap-3 py-3">
    <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-2 text-slate-500" aria-hidden="true">
      <Icon :icon="kindIcon(qualification.kind)" class="h-4 w-4" />
    </span>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-start gap-x-2 gap-y-1">
        <h3 class="min-w-0 flex-1 break-words text-sm font-semibold text-slate-900">{{ qualification.title }}</h3>
        <button v-if="isMe" type="button" class="btn-ghost -my-1 shrink-0 px-2 py-1 text-xs" :aria-label="`Editar «${qualification.title}»`" @click="emit('edit')">
          <Icon icon="pen" class="mr-1 h-3 w-3" />Editar
        </button>
      </div>
      <p class="break-words text-xs text-slate-500">{{ subtitle }}</p>
      <p v-if="period" class="text-xs tabular-nums text-slate-500">{{ period }}</p>
      <p v-if="qualification.details" class="mt-1 whitespace-pre-line break-words text-xs text-slate-700">{{ qualification.details }}</p>

      <div v-if="isMe" class="mt-1.5 flex flex-wrap gap-1.5">
        <Badge :tone="qualification.isPublic ? 'green' : 'slate'">
          <Icon :icon="qualification.isPublic ? 'globe' : 'lock'" class="mr-1 h-2.5 w-2.5" />{{ qualification.isPublic ? 'Pública' : 'Solo tú' }}
        </Badge>
        <Badge v-if="qualification.document" :tone="qualification.isPublic && qualification.showsDocument ? 'green' : 'slate'">
          <Icon :icon="qualification.isPublic && qualification.showsDocument ? 'eye' : 'eye-slash'" class="mr-1 h-2.5 w-2.5" />
          {{ qualification.isPublic && qualification.showsDocument ? 'Documento visible' : 'Documento solo para ti' }}
        </Badge>
      </div>

      <div v-if="qualification.document" class="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs">
        <Icon :icon="documentIcon(qualification.document.contentType)" class="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <button
          type="button"
          class="min-w-0 flex-1 text-left font-medium text-slate-800 [overflow-wrap:anywhere] hover:text-accent-400"
          :title="`Abrir ${qualification.document.fileName}`"
          @click="open()"
        >
          {{ qualification.document.fileName }}
        </button>
        <span class="text-slate-500">{{ formatBytes(qualification.document.sizeBytes) }}</span>
        <button type="button" class="btn-ghost px-1.5 py-1" aria-label="Descargar el documento" title="Descargar" @click="open(true)">
          <Icon icon="download" class="h-3 w-3" />
        </button>
      </div>
      <p v-if="error" class="mt-1 text-xs text-danger">{{ error }}</p>
    </div>
  </li>
</template>
