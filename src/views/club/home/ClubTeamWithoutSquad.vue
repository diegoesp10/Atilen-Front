<script setup lang="ts">
import { ref } from 'vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import CollapseRegion from '@/components/ui/collapse/CollapseRegion.vue';
import CollapseToggle from '@/components/ui/collapse/CollapseToggle.vue';
import { usePanelCollapse } from '@/composables/usePanelCollapse';
import type { ClubTeamDto } from '@/types/api';

/**
 * Un equipo del club que aún no tiene plantilla esta temporada: qué es y el botón para abrirla. Se pliega con la misma
 * clave que tendrá su plantilla (`club.squad.<equipo>`); plegada se queda el escudo, el nombre y «Abrir plantilla», con su
 * alto (self-start: no se estira al de la plantilla de al lado).
 */
const props = defineProps<{ team: ClubTeamDto; busy: boolean }>();
const emit = defineEmits<{ openSquad: [] }>();

const root = ref<HTMLElement | null>(null);
const { open, toggle, bodyId } = usePanelCollapse(() => `club.squad.${props.team.teamId}`, root);
</script>

<template>
  <article ref="root" class="card flex flex-wrap items-center gap-4" :class="open ? '' : 'self-start'" :aria-label="`Plantilla de ${team.teamName}`">
    <TeamCrest :src="team.teamCrestUrl" :name="team.teamName" :short-name="team.teamShortName" size="lg" />
    <!-- basis: con poco ancho, el botón baja a su línea en vez de estrujar el texto. -->
    <div class="min-w-0 flex-1 basis-52">
      <p class="eyebrow">Plantilla</p>
      <h2 class="min-w-0 break-words text-lg font-semibold text-slate-900">
        <CollapseToggle :open="open" :controls="bodyId" @toggle="toggle">{{ team.teamName }}</CollapseToggle>
      </h2>
      <CollapseRegion :id="bodyId" :open="open" class="text-sm text-slate-500">
        <p>
          Todavía no tiene plantilla esta temporada. Ábrela para que tu cuerpo técnico trabaje en ella (fichas, agenda,
          convocatorias, actas internas, vídeos y lesiones); los técnicos que nombres entrarán en la misma y tú la consultarás.
        </p>
      </CollapseRegion>
    </div>
    <button v-busy="busy" type="button" class="btn-primary" :disabled="busy || !team.seasonId" @click="emit('openSquad')">
      <Icon icon="users" class="mr-1.5 h-3.5 w-3.5" />Abrir plantilla
    </button>
  </article>
</template>
