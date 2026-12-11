<script setup lang="ts">
import type { TeamBoxOffice } from '@/components/attendance/boxOfficeTeams';
import TeamSwitcher from '@/components/teams/TeamSwitcher.vue';
import type { TeamSwitcherOption } from '@/components/teams/teamSwitcher';
import { number } from './clubAttendance';

/** El equipo con el que se trabaja y cómo va su taquilla. En estrecho, las cifras pasan debajo a todo el ancho. */
defineProps<{
  teamChoices: TeamSwitcherOption[];
  /** El equipo elegido, o ninguno para todo el club a la vez. */
  teamId: string | null;
  teamBox: TeamBoxOffice;
}>();
const emit = defineEmits<{ choose: [teamId: string | null] }>();
</script>

<template>
  <section class="card @container mb-6 p-3 sm:p-4" aria-label="Equipo de la taquilla">
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <TeamSwitcher class="min-w-0 flex-1 basis-64" :options="teamChoices" :model-value="teamId" @update:model-value="(id) => emit('choose', id)">
        <template #footer="{ close }">
          <RouterLink :to="{ name: 'home', hash: '#equipos' }" role="menuitem" data-menu-item class="menu-item" @click="close()">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-dashed border-line text-slate-500" aria-hidden="true">
              <Icon icon="plus" class="h-3.5 w-3.5" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block font-medium text-slate-900">Añadir equipos al club</span>
              <span class="block text-xs text-slate-500">Los que cubra la licencia del club tendrán aquí su taquilla</span>
            </span>
          </RouterLink>
        </template>
      </TeamSwitcher>
      <!-- Con un título en dos líneas (el móvil), las cifras siguen alineadas abajo. Por debajo de 360 px, menos relleno:
           «Sin apuntar», en mayúsculas, cabe sin partir la palabra. -->
      <dl class="grid w-full grid-cols-3 gap-2 text-center @3xl:w-auto @3xl:min-w-[20rem]">
        <div class="flex min-w-0 flex-col justify-between rounded-lg bg-surface-2 px-2 py-2 max-[360px]:px-1">
          <dt class="break-words text-2xs uppercase tracking-wide text-slate-500">En casa</dt>
          <dd class="font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ number(teamBox.home) }}</dd>
        </div>
        <div class="flex min-w-0 flex-col justify-between rounded-lg bg-surface-2 px-2 py-2 max-[360px]:px-1">
          <dt class="break-words text-2xs uppercase tracking-wide text-slate-500">Por jugar</dt>
          <dd class="font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ number(teamBox.upcoming) }}</dd>
        </div>
        <div class="flex min-w-0 flex-col justify-between rounded-lg px-2 py-2 max-[360px]:px-1" :class="teamBox.pending ? 'bg-warning-soft' : 'bg-surface-2'">
          <dt class="break-words text-2xs uppercase tracking-wide" :class="teamBox.pending ? 'text-warning-strong' : 'text-slate-500'">Sin apuntar</dt>
          <dd class="font-figures text-xl font-extrabold tabular-nums text-slate-900">{{ number(teamBox.pending) }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
