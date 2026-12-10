<script setup lang="ts">
import { computed, ref } from 'vue';
import PlayerName from '@/components/players/PlayerName.vue';
import Badge from '@/components/ui/Badge.vue';
import GroupByPositionToggle from '@/components/ui/GroupByPositionToggle.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import type { PositionGroup } from '@/composables/usePositionGrouping';
import type { Position, SquadPlayerDto } from '@/types/api';
import { formatDate, positionLabels, positionOptions, squadPlayerSourceLabels } from '@/utils/format';
import { inviteLink, isLeft, type PlayersSortKey } from './squadPlayers';
import EmptyState from '@/components/ui/EmptyState.vue';

/**
 * «Fichas e invitaciones»: las fichas de la plantilla (agrupadas por posición si se quiere, con los de baja al final),
 * el código personal de cada jugador y, para el cuerpo técnico, editar, dar de baja y reincorporar. El orden, la
 * agrupación y la ficha en edición (con su nombre y posición) los guarda la página, para que sigan al cambiar de
 * subpestaña; lo que se guarda, también.
 */
const props = defineProps<{
  squadId: string;
  players: SquadPlayerDto[];
  groups: PositionGroup<SquadPlayerDto>[];
  sortState: (key: PlayersSortKey) => { active: boolean; desc: boolean };
  activeCount: number;
  leftCount: number;
  canManage: boolean;
  canInvitePlayers: boolean;
  myEntryId: string | null;
  busy: boolean;
  waitingTrials: number;
}>();
const emit = defineEmits<{
  add: [];
  sort: [key: PlayersSortKey];
  startEdit: [player: SquadPlayerDto];
  saveEdit: [];
  generateCode: [player: SquadPlayerDto];
  remove: [player: SquadPlayerDto];
  reinstate: [player: SquadPlayerDto];
}>();
const grouped = defineModel<boolean>('grouped', { required: true });
const editingId = defineModel<string | null>('editingId', { required: true });
const editName = defineModel<string>('editName', { required: true });
const editPosition = defineModel<Position | ''>('editPosition', { required: true });

const columnCount = computed(() => 3 + (props.canInvitePlayers ? 1 : 0) + (props.canManage ? 1 : 0));

// --- Invitaciones personales ---
const copied = ref<string | null>(null);

// Copia el código o el enlace de alta que lo lleva ya puesto.
async function copyCode(player: SquadPlayerDto, asLink = false) {
  const code = player.inviteCode;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(asLink ? inviteLink(code) : code);
    copied.value = `${player.id}${asLink ? ':link' : ''}`;
    setTimeout(() => { if (copied.value?.startsWith(player.id)) copied.value = null; }, 2000);
  } catch {
    /* portapapeles no disponible: el código queda visible para copiarlo a mano */
  }
}
</script>

<template>
  <section class="card lg:col-span-2">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <h2 class="font-semibold text-slate-900">{{ canManage || canInvitePlayers ? 'Fichas e invitaciones' : 'Fichas' }}</h2>
        <button v-if="canManage" type="button" class="btn-primary btn-sm py-1.5" @click="emit('add')">
          <Icon icon="plus" class="mr-1.5 h-3 w-3" />Añadir jugador
          <Badge v-if="waitingTrials > 0" tone="amber">{{ waitingTrials }} a prueba</Badge>
        </button>
      </div>
      <div class="flex items-center gap-3">
        <GroupByPositionToggle v-if="activeCount > 0" v-model="grouped" />
        <span class="text-xs text-slate-500">{{ activeCount }} activos<template v-if="leftCount > 0"> · {{ leftCount }} de baja</template></span>
      </div>
    </div>

    <EmptyState v-if="players.length === 0" icon="users" compact>
      Todavía no hay fichas en la plantilla.<template v-if="canManage"> Impórtalas de la federación, en «Gestión de la plantilla», o añádelas con «Añadir jugador».</template>
    </EmptyState>

    <div v-else class="overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="text-xs text-slate-500">
          <tr>
            <SortHeader class="py-2 pr-3 text-left" label="Jugador" v-bind="sortState('name')" @sort="emit('sort', 'name')" />
            <SortHeader class="col-sm py-2 pr-3 text-left" label="Posición" title="Posición (portero, defensa, centrocampista, delantero)" v-bind="sortState('position')" @sort="emit('sort', 'position')" />
            <SortHeader class="col-md py-2 pr-3 text-left" label="Cuenta" title="Cuenta vinculada" v-bind="sortState('account')" @sort="emit('sort', 'account')" />
            <th v-if="canInvitePlayers" class="py-2 pr-3 text-left uppercase tracking-wide">Invitación personal</th>
            <th v-if="canManage" class="py-2 text-right uppercase tracking-wide" />
          </tr>
        </thead>
        <tbody v-for="group in groups" :key="group.key" class="divide-y divide-slate-100">
          <tr v-if="group.label">
            <td :colspan="columnCount" class="bg-surface-2 px-2 py-1.5 font-display text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              {{ group.label }} · {{ group.rows.length }}
              <span v-if="group.left" class="ml-1 font-sans font-normal normal-case tracking-normal">— estuvieron en la plantilla y ya no están: no se convocan, alinean ni citan; sus actas se conservan</span>
            </td>
          </tr>
          <tr v-for="player in group.rows" :key="player.id" :class="player.id === myEntryId ? 'bg-brand-500/10' : ''">
            <template v-if="isLeft(player)">
              <td class="py-2 pr-3">
                <RouterLink
                  :to="{ name: 'squad-player', params: { squadId, squadPlayerId: player.id } }"
                  class="font-medium text-slate-500 hover:text-accent-400 hover:underline"
                ><PlayerName :name="player.fullName" :photo-url="player.photoUrl" size="sm" /></RouterLink>
                <p class="text-xs text-slate-400">
                  <Badge>De baja</Badge><template v-if="player.leftOn"> desde el {{ formatDate(player.leftOn) }}</template>
                </p>
              </td>
              <td class="col-sm py-2 pr-3 text-slate-500">{{ player.position ? positionLabels[player.position] : '—' }}</td>
              <td class="col-md py-2 pr-3">
                <span class="text-xs text-slate-400">{{ player.linked ? 'Vinculado' : 'Sin vincular' }}</span>
              </td>
              <td v-if="canInvitePlayers" class="py-2 pr-3 text-xs text-slate-400">—</td>
              <td v-if="canManage" class="py-2 text-right whitespace-nowrap">
                <button v-busy="busy" type="button" class="btn-ghost btn-sm" :disabled="busy" @click="emit('reinstate', player)">Reincorporar</button>
              </td>
            </template>
            <template v-else-if="editingId === player.id">
              <td class="py-2 pr-3">
                <input v-model="editName" type="text" required maxlength="150" class="input px-2 py-1" aria-label="Nombre" />
              </td>
              <td class="col-sm py-2 pr-3">
                <SearchSelect
                  size="sm"
                  aria-label="Posición"
                  placeholder="Elige su posición"
                  :model-value="editPosition || null"
                  :options="positionOptions"
                  @update:model-value="editPosition = ($event as Position | null) ?? ''"
                />
              </td>
              <td class="col-md py-2 pr-3 text-xs text-slate-500">{{ player.linked ? player.linkedPlayerName : '—' }}</td>
              <td v-if="canInvitePlayers" class="py-2 pr-3 text-xs text-slate-500">{{ player.linked ? 'Vinculado' : '—' }}</td>
              <td class="py-2 text-right whitespace-nowrap">
                <button v-busy="busy" type="button" class="btn-primary btn-sm" :disabled="busy || !editPosition || !editName.trim()" :title="editPosition ? undefined : 'Elige su posición'" @click="emit('saveEdit')">Guardar</button>
                <button type="button" class="btn-ghost btn-sm ml-1" @click="editingId = null">Cancelar</button>
              </td>
            </template>
            <template v-else>
              <td class="py-2 pr-3">
                <RouterLink
                  :to="{ name: 'squad-player', params: { squadId, squadPlayerId: player.id } }"
                  class="font-medium text-slate-800 hover:text-accent-400 hover:underline"
                ><PlayerName :name="player.fullName" :photo-url="player.photoUrl" size="sm" /></RouterLink>
                <p class="text-xs text-slate-400">{{ squadPlayerSourceLabels[player.source] }}</p>
              </td>
              <td class="col-sm py-2 pr-3 text-slate-600">
                <template v-if="player.position">{{ positionLabels[player.position] }}</template>
                <span v-else-if="canManage" class="text-warning">Sin posición</span>
                <template v-else>—</template>
              </td>
              <td class="col-md py-2 pr-3">
                <Badge v-if="player.linked" tone="green">{{ player.id === myEntryId ? 'Eres tú' : 'Vinculado' }}</Badge>
                <span v-else class="text-xs text-slate-400">Sin vincular</span>
              </td>
              <td v-if="canInvitePlayers" class="py-2 pr-3">
                <span v-if="player.linked" class="text-xs text-slate-400">Código utilizado</span>
                <template v-else>
                  <p v-if="player.inviteCode" class="mb-1 font-mono text-sm tracking-widest text-slate-900">{{ player.inviteCode }}</p>
                  <div class="flex flex-wrap gap-1">
                    <button v-if="player.inviteCode" type="button" class="btn-secondary btn-sm px-2" :aria-label="`Copiar código de ${player.fullName}`" @click="copyCode(player)">{{ copied === player.id ? 'Copiado ✓' : 'Copiar' }}</button>
                    <button v-if="player.inviteCode" type="button" class="btn-ghost btn-sm px-2" :aria-label="`Copiar enlace de alta de ${player.fullName}`" title="Enlace a la página de alta con el código ya puesto" @click="copyCode(player, true)"><Icon icon="link" class="mr-1 h-3 w-3" />{{ copied === `${player.id}:link` ? 'Copiado ✓' : 'Enlace de alta' }}</button>
                    <button v-busy="busy" type="button" class="btn-ghost btn-sm px-2" :aria-label="`Generar código para ${player.fullName}`" :disabled="busy" @click="emit('generateCode', player)">{{ player.inviteCode ? 'Generar otro' : 'Generar código' }}</button>
                  </div>
                </template>
              </td>
              <td v-if="canManage" class="py-2 text-right whitespace-nowrap">
                <button v-busy="busy" type="button" class="btn-ghost btn-sm" :disabled="busy" @click="emit('startEdit', player)">Editar</button>
                <button v-busy="busy" type="button" class="btn-ghost-danger btn-sm" :disabled="busy" @click="emit('remove', player)">Baja</button>
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>

  </section>
</template>
