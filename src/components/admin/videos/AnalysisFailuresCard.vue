<script setup lang="ts">
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { CauseFilter } from './videosAdmin';

/** Los fallos del Ojeador: cuántos, por causa (la causa elegida filtra la lista, en v-model) y por versión. */
defineProps<{ count: number; causeOptions: ChoiceOption<CauseFilter>[]; byAnalyzer: [string, number][] }>();
const causeFilter = defineModel<CauseFilter>('cause', { required: true });
</script>

<template>
  <section class="card space-y-3">
    <div class="flex items-center gap-1.5">
      <h2 class="font-semibold text-slate-900">
        Fallos del Ojeador · {{ count }} {{ count === 1 ? 'vídeo' : 'vídeos' }}
      </h2>
      <InfoTip label="Cómo leer los fallos del Ojeador">
        Cada vídeo cuenta por la causa de su último intento, también si ha vuelto a la cola para reintentarlo. Elige una causa para ver solo
        esos vídeos en la lista; la insignia «Ojeador» de cada vídeo abre su análisis, con el tiempo de cada etapa y la salida de error del
        analizador.
      </InfoTip>
    </div>
    <ChoiceToggle v-model="causeFilter" :options="causeOptions" label="Fallos del Ojeador por causa" size="xs" min-item="8rem" />
    <p class="text-xs text-slate-500">
      Por versión:
      <template v-for="([analyzer, analyzerCount], i) in byAnalyzer" :key="analyzer">
        <template v-if="i"> · </template><span class="text-slate-700">{{ analyzer }}</span> {{ analyzerCount }}
      </template>
    </p>
  </section>
</template>
