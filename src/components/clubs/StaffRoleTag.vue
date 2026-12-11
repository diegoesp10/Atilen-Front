<script setup lang="ts">
import TeamCrest from '@/components/teams/TeamCrest.vue';
import type { StaffRole } from '@/types/api';
import { staffRoleIcons, staffRoleLabels } from '@/utils/format';

/**
 * Qué es cada técnico y de qué equipo, de un vistazo: el puesto (icono y nombre, resaltado) y a su lado el equipo (escudo
 * y nombre), «Fisio · CD Vallobín». El lector de pantalla oye «Fisio de CD Vallobín». Son dos piezas: si no caben en
 * una línea, el equipo baja debajo del puesto, y un nombre largo (también el del puesto, «Segundo entrenador», en el
 * móvil más estrecho) baja de línea entre palabras; nunca se corta.
 */
defineProps<{ role: StaffRole; teamName: string; teamShortName?: string | null; crestUrl?: string | null }>();
</script>

<template>
  <span class="inline-flex max-w-full flex-wrap items-center gap-1 text-xs leading-4" data-testid="staff-role-tag">
    <span class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2 py-0.5 font-semibold text-slate-900">
      <Icon :icon="staffRoleIcons[role]" class="h-3 w-3 shrink-0 text-accent-400" /><span>{{ staffRoleLabels[role] }}</span>
    </span>
    <span class="sr-only"> de </span>
    <span class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-slate-700">
      <TeamCrest :src="crestUrl ?? null" :name="teamName" :short-name="teamShortName ?? null" size="xs" decorative />
      <span>{{ teamName }}</span>
    </span>
  </span>
</template>
