<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Badge from '@/components/ui/Badge.vue';
import TeamName from '@/components/teams/TeamName.vue';
import type { InvitationClubDto } from '@/types/api';
import { invitationStatusLabels, invitationStatusTone } from './clubInvitations';

/**
 * Buscador de clubes del catálogo para invitarlos: al escribir salen los clubes con sus equipos y lo que ya tienen
 * (cuenta, invitación). El elegido es el v-model; un club con cuenta no se puede elegir. Con query, empieza buscándolo
 * (el nombre que escribió el club en su solicitud de piloto).
 */
const props = defineProps<{ token: string; inputId: string; query?: string }>();
const selected = defineModel<InvitationClubDto | null>({ required: true });
const emit = defineEmits<{ unauthorized: []; error: [message: string] }>();

const text = ref(props.query ?? '');
const suggestions = ref<InvitationClubDto[]>([]);
const open = ref(false);
const active = ref(-1);
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let searchId = 0;
const listId = `${props.inputId}-clubs`;

/** Lo que tiene cada club: cuenta dada de alta, invitación (y en qué estado) o nada. */
function clubState(club: InvitationClubDto): { label: string; tone: 'green' | 'blue' | 'slate' | 'red' | 'amber' } {
  if (club.registeredAs) return { label: 'Ya tiene cuenta', tone: 'blue' };
  if (!club.invitation) return { label: 'Sin invitación', tone: 'amber' };
  const state = invitationStatusLabels[club.invitation.status];
  return { label: club.invitation.status === 'available' ? `${state} · ${club.invitation.code}` : state, tone: invitationStatusTone[club.invitation.status] };
}

const teamsLine = (club: InvitationClubDto) =>
  club.teams.map((t) => (t.competitionName ? `${t.name} (${t.competitionName})` : t.name)).join(' · ');

function onInput() {
  if (selected.value && text.value !== selected.value.name) selected.value = null;
  if (searchTimer) clearTimeout(searchTimer);
  const value = text.value.trim();
  if (value.length < 2) {
    suggestions.value = [];
    open.value = false;
    return;
  }
  searchTimer = setTimeout(() => void search(value), 200);
}

async function search(value: string) {
  const id = ++searchId;
  let found: InvitationClubDto[] = [];
  try {
    found = await adminApi.invitationClubs(props.token, value);
  } catch (e) {
    if ((e as { status?: number }).status === 401) emit('unauthorized');
    else emit('error', errorMessage(e));
  }
  // Solo vale la respuesta de lo último escrito.
  if (id !== searchId) return;
  suggestions.value = found;
  active.value = found.length ? 0 : -1;
  open.value = true;
}

function choose(club: InvitationClubDto) {
  // Un club con cuenta ya no necesita invitación.
  if (club.registeredAs) return;
  selected.value = club;
  text.value = club.name;
  open.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value || suggestions.value.length === 0) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    active.value = (active.value + 1) % suggestions.value.length;
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    active.value = (active.value - 1 + suggestions.value.length) % suggestions.value.length;
  } else if (event.key === 'Enter' && active.value >= 0) {
    event.preventDefault();
    choose(suggestions.value[active.value]!);
  } else if (event.key === 'Escape') {
    open.value = false;
  }
}

/** Al salir del campo se cierra la lista; con un respiro para que el clic en una opción llegue antes. */
function onBlur() {
  setTimeout(() => {
    open.value = false;
  }, 150);
}

/** Tras crear la invitación, el campo vuelve a quedar vacío. */
function clear() {
  text.value = '';
  suggestions.value = [];
  selected.value = null;
}

defineExpose({ clear });

onMounted(() => {
  if (text.value.trim().length >= 2) void search(text.value.trim());
});
onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <div class="relative">
    <label class="label" :for="inputId">Club</label>
    <input
      :id="inputId"
      v-model="text"
      type="text"
      maxlength="200"
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      :aria-controls="listId"
      :aria-expanded="open"
      class="input"
      @input="onInput"
      @keydown="onKeydown"
      @focus="open = suggestions.length > 0"
      @blur="onBlur"
    />
    <ul
      v-if="open"
      :id="listId"
      role="listbox"
      class="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-lg border border-line bg-surface py-1 shadow-card"
    >
      <li v-if="suggestions.length === 0" class="px-3 py-2 text-sm text-slate-500">
        Ningún club ni equipo se llama así: solo se puede invitar a los clubes de las ligas que sigue Atilen.
      </li>
      <li
        v-for="(club, i) in suggestions"
        :key="club.teamId"
        role="option"
        :aria-selected="i === active"
        :aria-disabled="!!club.registeredAs"
        class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm pointer-coarse:min-h-tap"
        :class="[i === active ? 'bg-brand-500/15' : 'hover:bg-surface-2', club.registeredAs ? 'cursor-not-allowed opacity-60' : 'cursor-pointer']"
        @mousedown.prevent="choose(club)"
        @mouseenter="active = i"
      >
        <span class="min-w-0">
          <TeamName :name="club.name" :team-id="club.teamId" class="text-slate-900" size="sm" />
          <span class="block break-words text-xs text-slate-500">{{ teamsLine(club) }}</span>
        </span>
        <Badge :tone="clubState(club).tone">{{ clubState(club).label }}</Badge>
      </li>
    </ul>
    <p v-if="selected" class="mt-1 text-xs text-slate-500">
      La invitación será solo para {{ selected.name }}: en el alta irá fijado y no se podrá cambiar.
      <span v-if="selected.invitation?.status === 'available'" class="text-warning">Ya tiene una disponible ({{ selected.invitation.code }}); la nueva será otra más.</span>
    </p>
    <p v-else-if="text.trim().length >= 2 && !open" class="mt-1 text-xs text-warning">Elige el club de la lista.</p>
  </div>
</template>
