<script setup lang="ts">
import TeamCrest from '@/components/teams/TeamCrest.vue';
import PanelCard from '@/components/ui/PanelCard.vue';
import type { ClubFilialDto } from '@/types/api';

/** Filiales del club publicados después del alta, para añadirlos a la licencia. */
defineProps<{ filials: ClubFilialDto[]; busy: boolean }>();
const emit = defineEmits<{ add: [filial: ClubFilialDto] }>();
</script>

<template>
  <PanelCard title="Filiales sin añadir" collapse-key="club.filials" class="mb-6 scroll-mt-24">
    <template #aside>
      <span class="text-sm text-slate-500">{{ filials.length === 1 ? '1 por añadir' : `${filials.length} por añadir` }}</span>
    </template>
    <p class="mt-1 text-sm text-slate-500">
      Equipos de tu club que el proveedor ha publicado después de tu alta. Al añadirlos quedan cubiertos por la misma licencia, sin coste extra, y pueden usar las licencias de técnico del club.
    </p>
    <ul class="mt-3 divide-y divide-slate-100">
      <li v-for="filial in filials" :key="filial.teamId" class="flex flex-wrap items-center gap-3 py-3">
        <TeamCrest :src="filial.teamCrestUrl" :name="filial.teamName" />
        <div class="min-w-0 flex-1">
          <p class="break-words font-medium text-slate-900">{{ filial.teamName }}</p>
          <p v-if="filial.competitionName" class="text-xs text-slate-500">{{ filial.competitionName }}</p>
        </div>
        <button v-busy="busy" type="button" class="btn-primary btn-sm py-1.5" :disabled="busy" @click="emit('add', filial)">
          <Icon icon="plus" class="h-3 w-3" />Añadir a la licencia
        </button>
      </li>
    </ul>
  </PanelCard>
</template>
