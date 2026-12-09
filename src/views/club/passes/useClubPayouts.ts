import { computed, ref, shallowRef, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { bankAccount, freeOnlyReason } from '@/components/passes/passes';
import { confirmDialog } from '@/composables/useConfirm';
import type { ClubPayoutsDto } from '@/types/api';
import { formatMoney } from '@/utils/format';

/**
 * El saldo del club y sus cobros: dar de alta la cuenta de cobro (en la pasarela) y cobrar lo acumulado. Sin la cuenta
 * activa, los pases del club solo pueden ser gratis (`freeOnly`, con el porqué; null si puede poner precio o aún no se
 * sabe). Los errores van al aviso de la página.
 */
export function useClubPayouts(error: Ref<string | null>) {
  const router = useRouter();
  const payouts = shallowRef<ClubPayoutsDto | null>(null);
  const payoutBusy = ref<'cobrar' | 'onboard' | null>(null);
  const payoutNotice = ref<string | null>(null);
  const freeOnly = computed(() => (payouts.value ? freeOnlyReason(payouts.value.account) : null));

  async function loadPayouts() {
    payouts.value = await api.passes.payouts();
  }

  async function onboard() {
    payoutBusy.value = 'onboard';
    error.value = null;
    try {
      const { url } = await api.passes.startPayoutAccount();
      // La pasarela de verdad abre su propia página de alta (y vuelve aquí al acabar); la de prueba vuelve directa a «Cobros».
      if (/^https?:\/\//i.test(url)) {
        window.location.assign(url);
        return;
      }
      await router.push(url);
      await loadPayouts();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      payoutBusy.value = null;
    }
  }

  async function cobrar() {
    const data = payouts.value;
    if (!data?.account) return;
    const amount = formatMoney(data.balanceCents, data.currency);
    const to = bankAccount(data.account.bankLast4);
    const confirmed = await confirmDialog({
      title: 'Cobrar lo acumulado',
      message: `Se mandarán ${amount} a ${to} del club. Suele llegar en unos días laborables y lo verás en «Cobros».${
        data.simulated ? ' Es la pasarela de prueba: no se mueve dinero de verdad.' : ''
      }`,
      confirmLabel: `Cobrar ${amount}`,
    });
    if (!confirmed) return;
    payoutBusy.value = 'cobrar';
    error.value = null;
    payoutNotice.value = null;
    try {
      payouts.value = await api.passes.requestPayout();
      payoutNotice.value = `Cobro pedido: ${amount} van de camino a ${to}.`;
    } catch (e) {
      error.value = errorMessage(e);
      // Un rechazo devuelve el importe al saldo: se vuelve a leer para que se vea tal cual quedó.
      void loadPayouts().catch(() => undefined);
    } finally {
      payoutBusy.value = null;
    }
  }

  return { payouts, payoutBusy, payoutNotice, freeOnly, loadPayouts, onboard, cobrar };
}
