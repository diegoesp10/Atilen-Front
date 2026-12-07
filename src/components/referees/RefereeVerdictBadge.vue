<script setup lang="ts">
import { refereeVerdictIcons, refereeVerdictLabels } from '@/components/referees/refereeClips';
import type { RefereeCallVerdict } from '@/types/api';

/** «Acierto» o «Error» de una jugada adjunta a la nota a un árbitro. */
defineProps<{ verdict: RefereeCallVerdict }>();
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-2xs font-semibold text-white"
    :class="verdict === 'Wrong' ? 'bg-danger' : 'bg-success'"
  >
    <Icon :icon="refereeVerdictIcons[verdict]" class="h-2.5 w-2.5" />{{ refereeVerdictLabels[verdict] }}
  </span>
</template>
