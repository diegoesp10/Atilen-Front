<script setup lang="ts">
import TeamName from '@/components/teams/TeamName.vue';
import type { TeamStorageDto } from '@/types/api';
import { storagePacksLabel } from '@/utils/format';
import StorageMeter from './StorageMeter.vue';

/**
 * El espacio de vídeo de un equipo: su nombre, la barra de lo que ocupan sus vídeos contra el suyo (lo que incluye cada
 * equipo más las ampliaciones que le contrata el club) y, debajo, lo que ponga quien lo usa: el editor de ampliaciones o
 * el detalle de lo que ocupa. Resaltado cuando se llega a él desde un aviso de la campanita.
 */
withDefaults(defineProps<{ team: TeamStorageDto; highlighted?: boolean; size?: 'sm' | 'md' }>(), { highlighted: false, size: 'sm' });
</script>

<template>
  <div
    :id="`equipo-${team.teamId}`"
    class="scroll-mt-24 rounded-xl border px-3 py-3 transition"
    :class="highlighted ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-line'"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <TeamName :name="team.teamName" :crest-url="team.teamCrestUrl" :team-id="team.teamId" size="sm" class="min-w-0" />
      <span v-if="team.packs > 0" class="shrink-0 text-xs text-slate-500">+ {{ storagePacksLabel(team.packs) }}</span>
    </div>
    <StorageMeter :storage="team" :size="size" class="mt-2" />
    <slot />
  </div>
</template>
