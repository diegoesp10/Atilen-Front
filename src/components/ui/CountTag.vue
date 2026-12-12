<script setup lang="ts">
import { tagTones, type TagTone } from '@/components/ui/tag';

/**
 * Una cifra en un rótulo pequeño: lo pendiente de una tarjeta, los elementos de una pestaña, los avisos sin leer. Con el
 * tono de siempre (`plain`) es una cuenta sin más.
 */
withDefaults(defineProps<{ tone?: TagTone }>(), { tone: 'plain' });
</script>

<template>
  <span class="tag-figure min-w-5 py-[0.1875rem] text-2xs [--slant-cut:0.1875rem]" :class="tagTones[tone]"><slot /></span>
</template>
