<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { adminApi } from '@/api/admin';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import Badge from '@/components/ui/Badge.vue';
import FitTable from '@/components/ui/FitTable.vue';
import type { FitColumn } from '@/components/ui/table';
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
const sort = useSort<ClubInvitationDto, SortKey>(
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
const columns: FitColumn<SortKey, 'actions'>[] = [
  { key: 'code', label: 'Código', kind: 'text', bare: true, inline: true, class: 'font-mono tracking-widest whitespace-nowrap text-slate-900' },
  { key: 'club', label: 'Club', kind: 'text', bare: true, class: 'text-slate-700' },
  { key: 'status', label: 'Estado', kind: 'text', bare: true },
  { key: 'created', label: 'Creada', kind: 'date', class: 'text-xs whitespace-nowrap text-slate-600' },
  { key: 'expires', label: 'Caduca', kind: 'date', class: 'text-xs whitespace-nowrap text-slate-600' },
  { key: 'actions', label: 'Acciones', fixed: true, hidden: true, bare: true, align: 'right', class: 'whitespace-nowrap' },
];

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
      Cada código sirve para dar de alta un club una sola vez. Al crearla se copia el enlace de alta (/registro?<wbr />beta=CÓDIGO) para mandárselo.
      Técnicos y jugadores no la necesitan: entran con el código que les da su club.
    </p>

    <!-- Alineado arriba: las líneas de ayuda bajo el campo de club no deben bajar los demás campos. -->
    <form class="mb-4 flex flex-wrap items-start gap-3" @submit.prevent="create">
      <InvitationClubPicker
        ref="picker"
        v-model="selected"
        input-id="invite-note"
        :token="token"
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
        <button v-busy="creating" type="submit" class="btn-primary" :disabled="creating || !selected">Crear invitación</button>
      </div>
    </form>

    <Alert v-if="error" kind="error" class="mb-3">{{ error }}</Alert>
    <p v-if="!loading && invitations.length === 0" class="text-sm text-slate-500">Todavía no hay invitaciones.</p>

    <FitTable v-else-if="invitations.length" :columns="columns" :sort="sort" :row-key="(invitation) => invitation.id" label="Columna por la que se ordenan las invitaciones">
      <template #code="{ row }">{{ row.code }}</template>
      <template #club="{ row }">
        <TeamName v-if="row.teamId" :name="row.note ?? 'Club'" :team-id="row.teamId" />
        <template v-else>{{ row.note ?? '—' }}</template>
        <span v-if="row.clubName" class="block text-xs text-slate-500">Alta: {{ row.clubName }}</span>
      </template>
      <template #status="{ row }"><Badge :tone="statusTone[row.status]">{{ statusLabels[row.status] }}</Badge></template>
      <template #created="{ row }">{{ formatKickoff(row.createdAt) }}</template>
      <template #expires="{ row }">{{ row.expiresAt ? formatKickoff(row.expiresAt) : 'Nunca' }}</template>
      <template #actions="{ row }">
        <template v-if="row.status === 'available'">
          <button type="button" class="btn-ghost text-xs" @click="copy(row)">{{ copied === row.id ? 'Enlace copiado' : 'Copiar enlace' }}</button>
          <button type="button" class="btn-ghost-danger text-xs" @click="revoke(row)">Anular</button>
        </template>
      </template>
    </FitTable>
  </section>
</template>
