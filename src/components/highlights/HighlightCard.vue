<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import HighlightPoster from '@/components/highlights/HighlightPoster.vue';
import { formatClipLength, highlightKindIcons, highlightKindLabels, highlightStatusLabels, isPreparing } from '@/components/highlights/highlights';
import type { HighlightDto } from '@/types/highlights';
import { formatKickoff } from '@/utils/format';

/**
 * Una jugada en una lista: la portada (que la abre), el tipo, el título, el partido y los protagonistas. En la biblioteca
 * de la cuenta se edita, se manda y se quita; readonly (el club mirando las de sus jugadores) solo se ve.
 */
const props = defineProps<{
  highlight: HighlightDto;
  readonly?: boolean;
  /** Quién la cubre, dicho para quien la mira («Te la cubre el CD Ejemplo», «Cuenta para el club»…). */
  coverNote?: string | null;
  removing?: boolean;
}>();
const emit = defineEmits<{ play: []; edit: []; send: []; remove: [] }>();

const originNote = () =>
  props.highlight.origin === 'Sent'
    ? `${props.readonly ? 'Se la mandó' : 'Te la mandó'} ${props.highlight.sentBy}`
    : props.highlight.origin === 'Ojeador' ? 'Del Ojeador' : null;
</script>

<template>
  <article class="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
    <button
      type="button"
      class="group relative block text-left disabled:cursor-default"
      :disabled="highlight.status !== 'Ready'"
      :aria-label="`Ver «${highlight.title}»`"
      @click="emit('play')"
    >
      <HighlightPoster :highlight="highlight">
        <span v-if="highlight.status === 'Ready'" class="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25" aria-hidden="true">
          <span class="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white opacity-90 transition group-hover:scale-105 group-hover:opacity-100">
            <Icon icon="play" class="ml-0.5 h-4 w-4" />
          </span>
        </span>
        <span v-else class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 px-4 text-center text-xs font-semibold text-white">
          <span v-if="isPreparing(highlight)" class="busy-spinner h-5 w-5" aria-hidden="true" />
          <Icon v-else icon="triangle-exclamation" class="h-5 w-5 text-warning" />
          {{ highlightStatusLabels[highlight.status] }}
        </span>
        <span class="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-figures text-2xs font-semibold tabular-nums text-white">
          {{ formatClipLength(highlight.durationSeconds) }}
        </span>
      </HighlightPoster>
    </button>

    <div class="flex min-w-0 flex-1 flex-col p-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <Badge tone="blue"><Icon :icon="highlightKindIcons[highlight.kind]" class="mr-1 h-3 w-3" />{{ highlightKindLabels[highlight.kind] }}</Badge>
        <Badge v-if="originNote()" tone="slate">{{ originNote() }}</Badge>
      </div>
      <p class="mt-2 break-words font-semibold text-slate-900">{{ highlight.title }}</p>
      <p class="mt-0.5 break-words text-xs text-slate-500">
        {{ highlight.matchTitle }}<template v-if="highlight.kickoffAt"> · {{ formatKickoff(highlight.kickoffAt) }}</template>
      </p>
      <p v-if="highlight.players.length" class="mt-1 break-words text-xs text-slate-600">
        <Icon icon="user" class="mr-1 h-2.5 w-2.5 text-slate-400" />{{ highlight.players.map((p) => p.name).join(', ') }}
      </p>
      <p v-if="coverNote" class="mt-1 break-words text-xs text-slate-500">
        <Icon icon="shield-halved" class="mr-1 h-2.5 w-2.5 text-slate-400" />{{ coverNote }}
      </p>

      <div class="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        <button type="button" class="btn-secondary btn-sm py-1" :disabled="highlight.status !== 'Ready'" @click="emit('play')">
          <Icon icon="play" class="mr-1.5 h-2.5 w-2.5" />Ver
        </button>
        <template v-if="!readonly">
          <button type="button" class="btn-ghost btn-sm py-1" @click="emit('edit')">
            <Icon icon="pen" class="mr-1.5 h-2.5 w-2.5" />Editar
          </button>
          <button v-if="highlight.canSend && highlight.status !== 'Failed'" type="button" class="btn-ghost btn-sm py-1" @click="emit('send')">
            <Icon icon="paper-plane" class="mr-1.5 h-2.5 w-2.5" />Mandar
          </button>
          <button
            v-busy="removing"
            type="button"
            class="btn-ghost-danger btn-sm ml-auto py-1"
            :disabled="removing"
            :aria-label="`Quitar «${highlight.title}»`"
            title="Quitar de tu biblioteca"
            @click="emit('remove')"
          >
            <Icon icon="trash" class="h-2.5 w-2.5" />
          </button>
        </template>
      </div>
    </div>
  </article>
</template>
