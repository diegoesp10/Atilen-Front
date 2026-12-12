<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import { MY_CLUB_GROUP } from '@/composables/useMyClub';

/** `compact`: en el móvil solo la estrella (tablas estrechas); la palabra queda para los lectores de pantalla. */
defineProps<{ compact?: boolean }>();
</script>

<template>
  <!-- Distingue a tu club en clasificaciones, jornadas y listados de equipos. -->
  <Badge tone="club" class="shrink-0 whitespace-nowrap" :title="compact ? MY_CLUB_GROUP : undefined">
    <Icon v-if="compact" icon="star" class="h-2.5 w-2.5 sm:hidden" aria-hidden="true" /><span :class="compact ? 'max-sm:sr-only' : ''">{{ MY_CLUB_GROUP }}</span>
  </Badge>
</template>
