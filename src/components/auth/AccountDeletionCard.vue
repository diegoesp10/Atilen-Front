<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ApiError, errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { confirmDialog } from '@/composables/useConfirm';
import { useAuthStore } from '@/stores/auth';
import { PASSWORD_MAX_LENGTH } from '@/utils/password';

/**
 * «Darme de baja» de cualquier cuenta (derecho de supresión del RGPD): con la contraseña, la cuenta deja de poder usarse al
 * momento y se borra a los 30 días; hasta entonces se cancela desde «Entrar». Qué se borra y qué queda depende del tipo de
 * cuenta, y se dice antes de pedirla. Un club con saldo de los pases o con un cobro de camino tiene que cobrarlo antes.
 */
const auth = useAuthStore();
const router = useRouter();

const password = ref('');
const sending = ref(false);
const error = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});
/** El club aún tiene dinero de los pases: el aviso lleva a «Cobros». */
const moneyPending = ref(false);

const MONEY_CODES = new Set(['privacy.deletion_balance', 'privacy.deletion_payout_open']);

/** Lo que pasa con lo de cada tipo de cuenta; lo común va aparte. */
const consequence = computed(() => {
  if (auth.isClub)
    return 'Las plantillas de tus equipos se guardan cerradas, sin que nadie las vea, por si el club vuelve, y se borran pasado 1 año. Antes, cobra el saldo de los pases.';
  if (auth.isCoach)
    return 'Lo que has anotado en tus plantillas se queda en ellas a nombre de «Técnico dado de baja»; tu biblioteca, tus sesiones planificadas, tus titulaciones y tus seguimientos se borran.';
  return 'Si estás en una plantilla, tu ficha queda en su historial como «De baja», sin enlace a tu cuenta; tus lesiones y sus documentos se borran.';
});

async function submit() {
  if (!password.value || sending.value) return;
  const ok = await confirmDialog({
    title: 'Darme de baja',
    message: 'Tu cuenta dejará de poder usarse ahora mismo, en todos los dispositivos, y se borrará dentro de 30 días. Hasta entonces podrás cancelar la baja entrando con tu email y tu contraseña.',
    confirmLabel: 'Darme de baja',
    danger: true,
  });
  if (!ok) return;

  sending.value = true;
  error.value = null;
  fieldErrors.value = {};
  moneyPending.value = false;
  try {
    await auth.requestDeletion(password.value);
    await router.replace({ name: 'login' });
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fieldErrors).length) fieldErrors.value = e.fieldErrors;
    else error.value = errorMessage(e);
    moneyPending.value = e instanceof ApiError && MONEY_CODES.has(e.code ?? '');
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <section class="card" data-testid="account-deletion-card">
    <div class="flex items-center gap-2">
      <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon icon="user-xmark" class="h-4 w-4 text-slate-500" />Darme de baja</h2>
      <InfoTip label="Qué se borra y qué se guarda">
        A los 30 días se borran tu cuenta, tu perfil, tu foto, tus seguimientos, tus avisos, tus dispositivos y tus sesiones, y tu
        email queda libre para otra cuenta. Lo que es historial de un club (fichas de la plantilla, convocatorias, actas) se queda en
        el club, sin enlace a tu cuenta. Si tienes una licencia, su renovación se cancela al pedir la baja, sin devolución de lo ya pagado. Lo que la ley
        obliga a guardar (compras, pagos y movimientos del saldo) queda bloqueado durante su plazo, sin usarlo para nada más. Antes
        de irte puedes descargar tus datos.
      </InfoTip>
    </div>
    <p class="mt-1 max-w-2xl text-sm text-slate-500">
      Tu cuenta deja de poder usarse al momento y se borra a los 30 días; hasta entonces puedes cancelar la baja entrando con tu
      email y tu contraseña. {{ consequence }}
    </p>

    <Alert v-if="error" kind="error" class="mt-4">
      {{ error }}
      <RouterLink v-if="moneyPending" :to="{ name: 'club-passes' }" class="tap-target ml-1 font-semibold underline">Ir a Pases</RouterLink>
    </Alert>

    <form class="mt-4 grid max-w-xl grid-cols-1 gap-4" novalidate @submit.prevent="submit">
      <div>
        <label class="label" for="deletion-password">Tu contraseña</label>
        <input
          id="deletion-password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          :maxlength="PASSWORD_MAX_LENGTH"
          required
          class="input"
        />
        <p v-for="message in fieldErrors.password ?? []" :key="message" class="field-error">{{ message }}</p>
      </div>
      <div>
        <button v-busy="sending" type="submit" class="btn-danger" :disabled="!password || sending">
          <Icon icon="user-xmark" class="mr-1.5 h-3.5 w-3.5" />{{ sending ? 'Pidiendo la baja…' : 'Darme de baja' }}
        </button>
      </div>
    </form>
  </section>
</template>
