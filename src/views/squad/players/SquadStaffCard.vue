<script setup lang="ts">
import DisciplineBadge from '@/components/squads/DisciplineBadge.vue';
import PlayerAvatar from '@/components/teams/PlayerAvatar.vue';
import CardTally from '@/components/ui/CardTally.vue';
import type { SquadStaffDto, StaffDisciplineDto } from '@/types/api';
import { formatDate, staffRoleLabels } from '@/utils/format';

/** El cuerpo técnico de la plantilla, cada uno con su perfil y, si figura en las actas oficiales, sus tarjetas. */
defineProps<{ staff: SquadStaffDto[]; staffDiscipline: Map<string, StaffDisciplineDto>; canManage: boolean }>();
</script>

<template>
  <section class="card">
    <h2 class="mb-3 font-semibold text-slate-900">Cuerpo técnico</h2>
    <ul class="divide-y divide-slate-100 text-sm">
      <li v-for="member in staff" :key="member.coachId" class="py-2">
        <RouterLink :to="{ name: 'coach', params: { coachId: member.coachId } }" class="group flex items-center gap-3" :title="`Ver el perfil de ${member.displayName}`">
          <PlayerAvatar :src="member.photoUrl" :name="member.displayName" size="md" />
          <span class="min-w-0">
            <span class="block break-words font-medium text-slate-800 group-hover:text-accent-400">{{ member.displayName }}</span>
            <span class="block text-xs text-slate-500">
              {{ staffRoleLabels[member.role] }} · desde {{ formatDate(member.joinedAt) }}<template v-if="member.validUntil"> · hasta {{ formatDate(member.validUntil) }}</template>
            </span>
            <span v-if="staffDiscipline.get(member.coachId)" class="mt-1 flex flex-wrap items-center gap-2">
              <CardTally
                :yellow-cards="staffDiscipline.get(member.coachId)!.yellowCards"
                :red-cards="staffDiscipline.get(member.coachId)!.redCards"
                title="Tarjetas de la temporada en las actas oficiales"
              />
              <DisciplineBadge :discipline="staffDiscipline.get(member.coachId)!.next" staff />
            </span>
          </span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="canManage" class="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
      Los nombramientos los emite el club: cada técnico entra con su código de acceso y sale cuando caduca o se revoca.
    </p>
  </section>
</template>
