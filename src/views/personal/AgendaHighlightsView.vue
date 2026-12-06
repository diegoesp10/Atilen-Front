<script setup lang="ts">
import HighlightLibrary from '@/components/highlights/HighlightLibrary.vue';

/**
 * Las jugadas destacadas del técnico, en su Agenda: las que guarda del vídeo de los partidos de sus plantillas (cortadas a
 * mano o desde una acción del Ojeador). Son suyas: las conserva aunque cambie de equipo.
 */
</script>

<template>
  <HighlightLibrary empty-hint="Guárdalas desde el vídeo de un partido de tu plantilla: «Ver» y, bajo el reproductor, «Guardar como jugada». También desde una acción del Ojeador en el acta interna." />
</template>
