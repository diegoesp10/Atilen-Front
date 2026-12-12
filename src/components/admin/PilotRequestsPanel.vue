<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import EmailText from '@/components/ui/EmailText.vue';
import type { InvitationClubDto, PilotRequestDto, PilotRequestStatus } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import InvitationClubPicker from './InvitationClubPicker.vue';
import { copyInvitationLink } from './clubInvitations';

/**
 * Solicitudes de piloto del formulario público (/piloto): quién escribe y cómo contestarle. Se marcan contactadas o
 * descartadas, y al invitar se busca el club en el catálogo (empezando por el nombre que escribió) y se crea la
 * invitación de siempre, cuyo enlace se copia para mandárselo.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: []; invited: [] }>();

const requests = ref<PilotRequestDto[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const busy = ref<string | null>(null);
const copied = ref<string | null>(null);
const inviting = ref<string | null>(null);
const selected = ref<InvitationClubDto | null>(null);
const days = ref<number | null>(30);

const statusLabels: Record<PilotRequestStatus, string> = { New: 'Nueva', Contacted: 'Contactada', Invited: 'Invitada', Discarded: 'Descartada' };
const statusTone: Record<PilotRequestStatus, 'amber' | 'blue' | 'green' | 'slate'> = { New: 'amber', Contacted: 'blue', Invited: 'green', Discarded: 'slate' };

const filter = ref<'open' | 'all'>('open');
const isOpen = (r: PilotRequestDto) => r.status === 'New' || r.status === 'Contacted';
const openCount = computed(() => requests.value.filter(isOpen).length);
const filterOptions = computed(() => [
  { value: 'open' as const, label: `Abiertas (${openCount.value})` },
  { value: 'all' as const, label: `Todas (${requests.value.length})` },
]);
const shown = computed(() => (filter.value === 'open' ? requests.value.filter(isOpen) : requests.value));

async function guard<T>(action: () => Promise<T>): Promise<T | undefined> {
  try {
    error.value = null;
    return await action();
  } catch (e) {
    if ((e as { status?: number }).status === 401) emit('unauthorized');
    else error.value = errorMessage(e);
    return undefined;
  }
}

function replace(updated: PilotRequestDto) {
  requests.value = requests.value.map((r) => (r.id === updated.id ? updated : r));
}

async function load() {
  loading.value = true;
  const result = await guard(() => adminApi.pilotRequests(props.token));
  if (result) requests.value = result;
  loading.value = false;
}

async function setStatus(request: PilotRequestDto, status: Exclude<PilotRequestStatus, 'Invited'>) {
  busy.value = request.id;
  const updated = await guard(() => adminApi.changePilotRequestStatus(props.token, request.id, status));
  if (updated) replace(updated);
  busy.value = null;
}

function startInvite(request: PilotRequestDto) {
  selected.value = null;
  inviting.value = request.id;
}

async function invite(request: PilotRequestDto) {
  const club = selected.value;
  if (!club) return;
  busy.value = request.id;
  const updated = await guard(() => adminApi.invitePilotRequest(props.token, request.id, club.teamId, days.value || null));
  if (updated) {
    replace(updated);
    inviting.value = null;
    emit('invited');
    await copy(updated);
  }
  busy.value = null;
}

async function copy(request: PilotRequestDto) {
  if (!request.invitationCode || !(await copyInvitationLink(request.invitationCode))) return;
  copied.value = request.id;
  setTimeout(() => {
    if (copied.value === request.id) copied.value = null;
  }, 2500);
}

onMounted(load);
</script>

<template>
  <section class="card">
    <div class="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="font-semibold text-slate-900">Solicitudes de piloto</h2>
        <p class="text-xs text-slate-500">
          Las manda un club desde /piloto. Contéstale por correo o por teléfono y, si encaja, invítalo: se crea su invitación y se copia el enlace de alta.
          Se borran al año de su último cambio.
        </p>
      </div>
      <ChoiceToggle v-model="filter" :options="filterOptions" label="Qué solicitudes ver" min-item="8rem" />
    </div>

    <Alert v-if="error" kind="error" class="mb-3">{{ error }}</Alert>
    <p v-if="!loading && shown.length === 0" class="text-sm text-slate-500">
      {{ filter === 'open' ? 'Ninguna solicitud por atender.' : 'Todavía no ha llegado ninguna solicitud.' }}
    </p>

    <ul v-else class="space-y-3">
      <li v-for="request in shown" :key="request.id" class="rounded-lg border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="min-w-0 break-words font-semibold text-slate-900">{{ request.clubName }}</p>
          <span class="flex items-center gap-2 text-xs text-slate-500">
            {{ formatKickoff(request.createdAt) }}
            <Badge :tone="statusTone[request.status]">{{ statusLabels[request.status] }}</Badge>
          </span>
        </div>
        <p class="mt-1 break-words text-sm text-slate-700">
          {{ request.contactName }}<template v-if="request.role"> · {{ request.role }}</template>
        </p>
        <p class="flex flex-wrap gap-x-3 text-sm">
          <a :href="`mailto:${request.email}`" class="inline-flex min-w-0 items-center text-accent-400 pointer-coarse:min-h-tap hover:underline"><EmailText :email="request.email" class="min-w-0" /></a>
          <a v-if="request.phone" :href="`tel:${request.phone.replace(/\s/g, '')}`" class="inline-flex items-center text-accent-400 pointer-coarse:min-h-tap hover:underline">{{ request.phone }}</a>
        </p>
        <p v-if="request.teams" class="mt-1 break-words text-xs text-slate-600"><span class="font-medium">Equipos:</span> {{ request.teams }}</p>
        <p v-if="request.message" class="mt-1 whitespace-pre-line break-words text-sm text-slate-600">{{ request.message }}</p>

        <form v-if="inviting === request.id" class="mt-3 flex flex-wrap items-start gap-3" @submit.prevent="invite(request)">
          <InvitationClubPicker
            v-model="selected"
            :input-id="`pilot-club-${request.id}`"
            :token="token"
            :query="request.clubName"
            class="min-w-0 flex-1 basis-56"
            @unauthorized="emit('unauthorized')"
            @error="(message) => (error = message)"
          />
          <label class="w-36">
            <span class="label">Caduca en (días)</span>
            <input v-model.number="days" type="number" min="1" max="365" placeholder="Nunca" class="input" />
          </label>
          <div>
            <span class="label invisible" aria-hidden="true">Crear</span>
            <div class="flex flex-wrap gap-2">
              <button v-busy="busy === request.id" type="submit" class="btn-primary pointer-coarse:min-h-tap" :disabled="busy === request.id || !selected">Crear invitación</button>
              <button type="button" class="btn-ghost pointer-coarse:min-h-tap" @click="inviting = null">Cancelar</button>
            </div>
          </div>
        </form>

        <div v-else class="mt-2 flex flex-wrap items-center gap-2">
          <template v-if="request.status === 'Invited'">
            <span class="font-mono text-sm tracking-widest text-slate-900">{{ request.invitationCode }}</span>
            <button v-if="request.invitationCode" type="button" class="btn-ghost text-xs pointer-coarse:min-h-tap" @click="copy(request)">
              {{ copied === request.id ? 'Enlace copiado' : 'Copiar enlace' }}
            </button>
          </template>
          <template v-else>
            <button type="button" class="btn-primary text-xs pointer-coarse:min-h-tap" :disabled="busy === request.id" @click="startInvite(request)">Invitar</button>
            <button v-if="request.status === 'New'" type="button" class="btn-ghost text-xs pointer-coarse:min-h-tap" :disabled="busy === request.id" @click="setStatus(request, 'Contacted')">
              Marcar contactada
            </button>
            <button v-if="request.status !== 'Discarded'" type="button" class="btn-ghost-danger text-xs pointer-coarse:min-h-tap" :disabled="busy === request.id" @click="setStatus(request, 'Discarded')">
              Descartar
            </button>
            <button v-else type="button" class="btn-ghost text-xs pointer-coarse:min-h-tap" :disabled="busy === request.id" @click="setStatus(request, 'New')">Recuperar</button>
          </template>
        </div>
      </li>
    </ul>
  </section>
</template>
