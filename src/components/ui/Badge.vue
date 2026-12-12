<script setup lang="ts">
import { tagTones, type TagTone } from '@/components/ui/tag';

/**
 * El marcador de toda la app: un rótulo de color macizo, cortado en diagonal. Es la única forma de poner una etiqueta
 * («Vigente», «Lesionado», «Cada 1 h»): nada de pastillas hechas a mano (scripts/check-tags.mjs). Solo texto, sin icono:
 * el color y la palabra ya lo dicen.
 */
withDefaults(defineProps<{ tone?: TagTone }>(), { tone: 'slate' });
</script>

<template>
  <span class="tag" :class="tagTones[tone]"><slot /></span>
</template>
