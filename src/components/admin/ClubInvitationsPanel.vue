<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import SortHeader from '@/components/ui/SortHeader.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { useSort } from '@/composables/useSort';
import type { ClubInvitationDto, InvitationClubDto } from '@/types/api';
import { formatKickoff } from '@/utils/format';
import TeamName from '@/components/teams/TeamName.vue';
import InvitationClubPicker from './InvitationClubPicker.vue';
import { copyInvitationLink, invitationStatusLabels as statusLabels, invitationStatusOrder as statusOrder, invitationStatusTone as statusTone } from './clubInvitations';

/**
 * Invitaciones de la beta cerrada: cada código sirve para que un club se dé de alta una sola vez. Se comparte el enlace
 * /registro?beta=CODIGO, que abre el alta de club con el código puesto y el club fijado: cada invitación es para un club
 * del catálogo, que se busca al escribir viendo cuáles tienen ya invitación o cuenta.
 */
const props = defineProps<{ token: string }>();
const emit = defineEmits<{ unauthorized: [] }>();

const invitations = ref<ClubInvitationDto[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const days = ref<number | null>(30);
const creating = ref(false);
const copied = ref<string | null>(null);
const selected = ref<InvitationClubDto | null>(null);
const picker = ref<InstanceType<typeof InvitationClubPicker> | null>(null);

type SortKey = 'code' | 'club' | 'status' | 'created' | 'expires';
const { sorted, sortBy, state } = useSort<ClubInvitationDto, SortKey>(
  invitations,
  {
    code: (i) => i.code,
    club: (i) => i.note,
    status: (i) => statusOrder[i.status],
    created: (i) => Date.parse(i.createdAt),
    // Sin caducidad es la más lejana.
    expires: (i) => (i.expiresAt ? Date.parse(i.expiresAt) : Number.MAX_SAFE_INTEGER),
  },
  'created',
  { ascendingFirst: ['code', 'club', 'status'] },
);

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

async function load() {
  loading.value = true;
  const result = await guard(() => adminApi.invitations(props.token));
  if (result) invitations.value = result;
  loading.value = false;
}

async function create() {
  const club = selected.value;
  if (!club) return;
  creating.value = true;
  const created = await guard(() => adminApi.createInvitation(props.token, null, days.value || null, club.teamId));
  if (created) {
    invitations.value = [created, ...invitations.value];
    picker.value?.clear();
    await copy(created);
  }
  creating.value = false;
}

async function revoke(invitation: ClubInvitationDto) {
  const ok = await confirmDialog({
    title: `Anular la invitación ${invitation.code}`,
    message: 'Dejará de servir para dar de alta un club. Los clubes que ya entraron no se ven afectados.',
    confirmLabel: 'Anular',
    danger: true,
  });
  if (!ok) return;
  const updated = await guard(() => adminApi.revokeInvitation(props.token, invitation.id));
  if (updated) invitations.value = invitations.value.map((i) => (i.id === updated.id ? { ...updated, clubName: i.clubName } : i));
}

async function copy(invitation: ClubInvitationDto) {
  if (!(await copyInvitationLink(invitation.code))) return;
  copied.value = invitation.id;
  setTimeout(() => {
    if (copied.value === invitation.id) copied.value = null;
  }, 2500);
}

defineExpose({ load });

onMounted(load);
</script>

<template>
  <section class="card">
    <h2 class="font-semibold text-slate-900">Invitaciones de clubes (beta cerrada)</h2>
    <p class="mb-3 text-xs text-slate-500">
      Cada código sirve para dar de alta un club una sola vez. Al crearla se copia el enlace de alta (/registro?beta=CÓDIGO) para mandárselo.
      Técnicos y jugadores no la necesitan: entran con el código que les da su club.
    </p>

    <!-- Alineado arriba: las líneas de ayuda bajo el campo de club no deben bajar los demás campos. -->
    <form class="mb-4 flex flex-wrap items-start gap-3" @submit.prevent="create">
      <InvitationClubPicker
        ref="picker"
        v-model="selected"
        input-id="invite-note"
        :token="token"
        class="min-w-[14rem] flex-1"
        @unauthorized="emit('unauthorized')"
        @error="(message) => (error = message)"
      />
      <label class="w-36">
        <span class="label">Caduca en (días)</span>
        <input v-model.number="days" type="number" min="1" max="365" placeholder="Nunca" class="input" />
      </label>
      <div>
        <span class="label invisible" aria-hidden="true">Crear</span>
        <button v-busy="creating" type="submit" class="btn-primary" :disabled="creating || !selected">Crear invitación</button>
      </div>
    </form>

    <Alert v-if="error" kind="error" class="mb-3">{{ error }}</Alert>
    <p v-if="!loading && invitations.length === 0" class="text-sm text-slate-500">Todavía no hay invitaciones.</p>

    <div v-else-if="invitations.length" class="overflow-x-auto rounded-lg border border-slate-200">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <SortHeader class="px-3 py-2 text-left" label="Código" v-bind="state('code')" @sort="sortBy('code')" />
            <SortHeader class="px-3 py-2 text-left" label="Club" v-bind="state('club')" @sort="sortBy('club')" />
            <SortHeader class="px-3 py-2 text-left" label="Estado" v-bind="state('status')" @sort="sortBy('status')" />
            <SortHeader class="px-3 py-2 text-left" label="Creada" v-bind="state('created')" @sort="sortBy('created')" />
            <SortHeader class="px-3 py-2 text-left" label="Caduca" v-bind="state('expires')" @sort="sortBy('expires')" />
            <th class="px-3 py-2 text-right" />
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="invitation in sorted" :key="invitation.id">
            <td class="px-3 py-2 font-mono tracking-widest text-slate-900">{{ invitation.code }}</td>
            <td class="px-3 py-2 text-slate-700">
              <TeamName v-if="invitation.teamId" :name="invitation.note ?? 'Club'" :team-id="invitation.teamId" />
              <template v-else>{{ invitation.note ?? '—' }}</template>
              <span v-if="invitation.clubName" class="block text-xs text-slate-500">Alta: {{ invitation.clubName }}</span>
            </td>
            <td class="px-3 py-2"><Badge :tone="statusTone[invitation.status]">{{ statusLabels[invitation.status] }}</Badge></td>
            <td class="px-3 py-2 text-xs whitespace-nowrap text-slate-600">{{ formatKickoff(invitation.createdAt) }}</td>
            <td class="px-3 py-2 text-xs whitespace-nowrap text-slate-600">{{ invitation.expiresAt ? formatKickoff(invitation.expiresAt) : 'Nunca' }}</td>
            <td class="px-3 py-2 text-right whitespace-nowrap">
              <template v-if="invitation.status === 'available'">
                <button type="button" class="btn-ghost text-xs" @click="copy(invitation)">{{ copied === invitation.id ? 'Enlace copiado' : 'Copiar enlace' }}</button>
                <button type="button" class="btn-ghost-danger text-xs" @click="revoke(invitation)">Anular</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
