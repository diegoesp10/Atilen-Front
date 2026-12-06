<script setup lang="ts">
import HighlightLibrary from '@/components/highlights/HighlightLibrary.vue';
import PageHeader from '@/components/ui/PageHeader.vue';

/**
 * «Mis jugadas» del jugador: las que guarda del vídeo de los partidos de su plantilla (él es el protagonista) y las que le
 * manda el cuerpo técnico. Son suyas: las conserva aunque deje el equipo.
 */
</script>

<template>
  <PageHeader title="Mis jugadas" subtitle="Tus mejores acciones en vídeo, guardadas por ti o mandadas por tu cuerpo técnico." />
  <HighlightLibrary empty-hint="Guárdalas desde el vídeo de un partido de tu plantilla («Ver» y, bajo el reproductor, «Guardar como jugada»). Las que te mande tu cuerpo técnico también llegan aquí." />
</template>
