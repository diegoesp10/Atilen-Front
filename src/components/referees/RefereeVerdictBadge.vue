<script setup lang="ts">
import { refereeVerdictLabels } from '@/components/referees/refereeClips';
import Badge from '@/components/ui/Badge.vue';
import type { RefereeCallVerdict } from '@/types/api';

/** «Acierto» o «Error» de una jugada adjunta a la nota a un árbitro. */
defineProps<{ verdict: RefereeCallVerdict }>();
</script>

<template>
  <Badge :tone="verdict === 'Wrong' ? 'red' : 'green'">{{ refereeVerdictLabels[verdict] }}</Badge>
</template>
