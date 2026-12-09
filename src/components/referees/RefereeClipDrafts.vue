<script setup lang="ts">
import InfoTip from '@/components/ui/InfoTip.vue';
import { formatClipClock, formatClipLength } from '@/components/highlights/highlights';
import RefereeVerdictBadge from '@/components/referees/RefereeVerdictBadge.vue';
import { refereeCallLabels, type RefereeClipDraft } from '@/components/referees/refereeClips';

/**
 * Las jugadas preparadas para una nota a un árbitro, aún sin guardar: cuántas van de las que caben, el botón para recortar
 * otra y la lista con lo que enseña cada una, que se puede quitar mientras no se guarde. Sirve al poner la nota y al añadir
 * jugadas a la nota ya puesta; guardarlas es cosa de quien lo usa.
 */
withDefaults(
  defineProps<{
    clips: RefereeClipDraft[];
    /** Las que caben: 5 al poner la nota; las que le quedan a la nota ya puesta. */
    limit: number;
    refereeName: string;
    title?: string;
    disabled?: boolean;
    error?: string | null;
  }>(),
  { title: 'Jugadas del vídeo', disabled: false, error: null },
);
const emit = defineEmits<{ cut: []; remove: [key: string] }>();
</script>

<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-1">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {{ title }}
          <span class="font-figures font-normal normal-case tabular-nums">({{ clips.length }} de {{ limit }})</span>
        </p>
        <InfoTip label="Adjuntar jugadas a la nota">
          Si en el vídeo del partido se ve un acierto o un error del árbitro (una falta, un penalti, un fuera de juego…),
          recórtalo y adjúntalo a la nota: hasta 5 entre todas. Solo vale el vídeo de este partido que subió tu equipo, y si
          aún no está, puedes añadirlas después a la nota guardada. Se recortan al guardarlas, son públicas como la nota
          (también sin cuenta) y no se pueden quitar después. Cuentan en el espacio de vídeo de tu equipo.
        </InfoTip>
      </div>
      <button
        type="button"
        class="btn-secondary btn-sm py-1.5"
        :disabled="disabled || clips.length >= limit"
        @click="emit('cut')"
      ><Icon icon="scissors" class="mr-1.5 h-3 w-3" />Adjuntar una jugada</button>
    </div>
    <ul v-if="clips.length" class="space-y-1.5" :aria-label="`Jugadas para la nota de ${refereeName}`">
      <li
        v-for="clip in clips"
        :key="clip.key"
        class="flex items-start justify-between gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs"
      >
        <div class="min-w-0">
          <p class="flex flex-wrap items-center gap-1">
            <RefereeVerdictBadge :verdict="clip.request.verdict" />
            <strong class="text-slate-800">{{ refereeCallLabels[clip.request.call] }}</strong>
            <span v-if="clip.request.minute != null" class="text-slate-500">· min. {{ clip.request.minute }}</span>
            <span class="font-figures tabular-nums text-slate-500">
              · {{ formatClipClock(clip.request.startSeconds) }}–{{ formatClipClock(clip.request.endSeconds) }}
              ({{ formatClipLength(clip.request.endSeconds - clip.request.startSeconds) }})
            </span>
          </p>
          <p class="mt-0.5 break-words text-slate-500">{{ clip.videoTitle }}</p>
          <p v-if="clip.request.note" class="mt-0.5 break-words text-slate-700">{{ clip.request.note }}</p>
        </div>
        <button
          type="button"
          class="btn-ghost-danger btn-sm shrink-0 px-2 py-1"
          :disabled="disabled"
          :aria-label="`Quitar la jugada: ${refereeCallLabels[clip.request.call]}`"
          @click="emit('remove', clip.key)"
        ><Icon icon="xmark" class="h-3 w-3" /></button>
      </li>
    </ul>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>
