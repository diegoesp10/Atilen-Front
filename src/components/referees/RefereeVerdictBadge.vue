<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import { refereeVerdictIcons, refereeVerdictLabels } from '@/components/referees/refereeClips';
import type { RefereeCallVerdict } from '@/types/api';

/** «Acierto» o «Error» de una jugada adjunta a la nota a un árbitro. */
defineProps<{ verdict: RefereeCallVerdict }>();
</script>

<template>
  <Badge :tone="verdict === 'Wrong' ? 'red' : 'green'">
    <Icon :icon="refereeVerdictIcons[verdict]" class="mr-1 h-2.5 w-2.5" />{{ refereeVerdictLabels[verdict] }}
  </Badge>
</template>
