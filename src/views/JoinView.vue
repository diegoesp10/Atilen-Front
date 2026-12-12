<script setup lang="ts">
import { onMounted, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import CodeForm from '@/components/ui/CodeForm.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { useAuthStore } from '@/stores/auth';
import type { SquadInviteDto } from '@/types/api';
import { positionLabels } from '@/utils/format';
import TeamName from '@/components/teams/TeamName.vue';
import PlayerName from '@/components/players/PlayerName.vue';

const props = defineProps<{ code?: string }>();
const auth = useAuthStore();
const router = useRouter();
const code = ref((props.code ?? '').toUpperCase());
const checkedCode = ref('');
const loading = ref(false);
const joining = ref(false);
const error = ref<string | null>(null);
const invite = shallowRef<SquadInviteDto | null>(null);

watch(code, () => {
  invite.value = null;
  checkedCode.value = '';
  error.value = null;
}, { flush: 'sync' });

async function lookup() {
  if (loading.value || joining.value) return;
  const submittedCode = code.value;
  loading.value = true;
  error.value = null;
  invite.value = null;
  try {
    const result = await api.players.invite(submittedCode);
    if (code.value === submittedCode) {
      invite.value = result;
      checkedCode.value = submittedCode;
    }
  } catch (e) {
    if (code.value === submittedCode) error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}

async function joinAsPlayer() {
  if (!invite.value || !checkedCode.value || joining.value) return;
  joining.value = true;
  error.value = null;
  try {
    auth.setPlayer(await api.players.joinSquad({ inviteCode: checkedCode.value }));
    await auth.refreshAccount();
    await router.push({ name: 'home' });
  } catch (e) {
    error.value = errorMessage(e);
    invite.value = null;
    checkedCode.value = '';
  } finally {
    joining.value = false;
  }
}

onMounted(() => {
  if (auth.isPlayer && code.value && !auth.playerSquad) void lookup();
});
</script>

<template>
  <div class="mx-auto max-w-2xl">
    <PageHeader title="Vincula tu ficha de jugador" subtitle="Tu club o entrenador genera un código personal para tu ficha y te lo entrega. Con él, tu cuenta pasa a ser esa ficha." />

    <Alert v-if="auth.isCoach" kind="info">
      Los códigos personales de jugador son para los jugadores. Tu club te entrega un
      <RouterLink to="/codigo-acceso" class="font-medium underline">código de acceso para el cuerpo técnico</RouterLink>.
    </Alert>
    <Alert v-else-if="auth.isPlayer && auth.playerSquad" kind="info" class="mb-4">
      <p>Ya estás vinculado a <strong><TeamName :name="auth.playerSquad.teamName" :crest-url="auth.playerSquad.teamCrestUrl" :team-id="auth.playerSquad.teamId" /></strong></p>
      <p class="mt-1">
        Para cambiar de plantilla, desvincúlate primero desde <RouterLink to="/" class="font-medium underline">tu panel</RouterLink> y
        pide un código personal nuevo.
      </p>
    </Alert>

    <div v-else-if="auth.isPlayer" class="card">
      <Alert v-if="error" kind="error" class="mb-4">{{ error }}</Alert>
      <CodeForm
        id="code"
        v-model="code"
        label="Tu código personal de invitación"
        placeholder="ABCD2345EFGH"
        :minlength="4"
        :maxlength="20"
        :busy="loading"
        :disabled="joining"
        @submit="lookup"
      >
        {{ loading ? 'Comprobando…' : 'Comprobar mi código' }}
      </CodeForm>
      <p class="mt-3 text-xs text-slate-500">El código solo sirve para una ficha y se usa una vez. Tu cuenta pasará a llamarse como la ficha.</p>

      <template v-if="invite">
        <div class="mt-6 rounded-lg bg-slate-50 p-4">
          <p class="font-semibold text-slate-900"><TeamName :name="invite.teamName" :crest-url="invite.teamCrestUrl" :team-id="invite.teamId" size="sm" /></p>
          <p class="text-sm text-slate-500">{{ invite.competitionName }} · {{ invite.seasonLabel }}</p>
        </div>
        <div class="mt-4 rounded-xl border border-accent-400/40 bg-brand-500/10 p-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-own">Tu ficha de jugador</p>
          <p class="mt-1 text-lg font-semibold text-slate-900"><PlayerName :name="invite.player.fullName" :photo-url="invite.player.photoUrl" size="sm" /></p>
          <p v-if="invite.player.position" class="mt-1 text-sm text-slate-500">{{ positionLabels[invite.player.position] }}</p>
          <button v-busy="joining" type="button" class="btn-primary mt-4 max-sm:w-full" :disabled="joining" @click="joinAsPlayer">
            {{ joining ? 'Vinculando…' : 'Vincular mi ficha' }}
          </button>
        </div>
      </template>
    </div>
    <Alert v-else kind="info">Las invitaciones a una plantilla son para cuentas de jugador.</Alert>
  </div>
</template>
