import { computed, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { addOnProration, chargeNotice, isSubscribed, renewalAddOns } from '@/components/licensing/plans';
import { confirmResumeRenewal } from '@/components/licensing/resumeRenewal';
import { useAlertsStore } from '@/stores/alerts';
import { confirmDialog } from '@/composables/useConfirm';
import { useAuthStore } from '@/stores/auth';
import type { BillingInterval, ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { billingIntervalLabels, billingIntervalSuffix, formatDate, staffCountLabel } from '@/utils/format';
import { usePlanPricing } from './usePlanPricing';

/**
 * Lo que «Precios» sabe y hace: el catálogo (y, para un club, su licencia), contratarla o reactivar su renovación, y con
 * ella contratada, cambiar sus técnicos, su facturación y el espacio de sus equipos. Con un periodo pagado, lo que se
 * añade se cobra al momento: cada confirmación dice cuánto y lo que se pagará desde la renovación.
 */
export function useLicensePlans() {
  const auth = useAuthStore();
  const router = useRouter();
  const alerts = useAlertsStore();

  const catalog = shallowRef<LicensingCatalogDto | null>(null);
  const license = ref<ClubLicenseDto | null>(null);
  const loading = ref(true);
  const error = ref<string | null>(null);
  const notice = ref<string | null>(null);
  const interval = ref<BillingInterval>('Monthly');
  const busy = ref(false);

  async function load() {
    loading.value = true;
    error.value = null;
    try {
      if (auth.isClub) {
        const status = await api.licensing.status();
        catalog.value = status.catalog;
        license.value = status.licenses[0] ?? null;
      } else {
        catalog.value = await api.licensing.plans();
      }
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      loading.value = false;
    }
  }
  watch(() => auth.isClub, load, { immediate: true });

  const subscribed = computed(() => (license.value ? isSubscribed(license.value) : false));
  // Contratada pero con la renovación cancelada y aún vigente: se reactiva en vez de contratar otra vez.
  const resumable = computed(() => !!license.value && license.value.contracted && !license.value.autoRenew && license.value.status !== 'Expired');

  async function resumeRenewal() {
    if (!license.value || !catalog.value || !(await confirmResumeRenewal(license.value, catalog.value))) return;
    busy.value = true;
    error.value = null;
    try {
      license.value = await api.licensing.resumeRenewal();
      notice.value = `Listo: la licencia de ${license.value.clubName} vuelve a renovarse sola.`;
      void alerts.load();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  // El selector arranca en la facturación que ya tiene la licencia.
  watch(license, (l) => { if (l?.interval) interval.value = l.nextInterval ?? l.interval; }, { immediate: true });

  const { currency, money, total, seatPrice } = usePlanPricing(catalog, interval);
  const inTrial = computed(() => !!license.value && (license.value.status === 'Trial' || !license.value.paidUntil));

  // --- Contratar la licencia de club (con todos sus equipos y los técnicos que se quieran ya)

  const checkingOut = ref(false);
  const checkoutSeats = ref(0);

  function openCheckout() {
    checkoutSeats.value = license.value?.staffInUse ?? 0;
    checkingOut.value = true;
  }

  async function checkout() {
    if (!license.value) return;
    busy.value = true;
    error.value = null;
    try {
      const session = await api.licensing.beginCheckout(interval.value, checkoutSeats.value);
      checkingOut.value = false;
      if (/^https?:\/\//.test(session.url)) window.location.assign(session.url);
      else await router.push(session.url);
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  // --- Técnicos de una licencia ya contratada

  const seats = ref(0);
  watch(license, (l) => { if (l) seats.value = l.nextStaffSeats ?? l.staffSeats; }, { immediate: true });
  const seatsTarget = computed(() => (license.value ? license.value.nextStaffSeats ?? license.value.staffSeats : 0));
  // Añadir sube de los que hay ya; quitar baja de los de la renovación; entre medias, solo cambia una reducción ya pedida.
  const seatsAction = computed(() =>
    license.value && seats.value > license.value.staffSeats ? 'Añadir' : seats.value < seatsTarget.value ? 'Quitar' : 'Cambiar',
  );

  async function saveSeats() {
    const l = license.value;
    if (!l || seats.value === seatsTarget.value) return;
    const added = seats.value - l.staffSeats;
    const renewal = l.renewsOn ? formatDate(l.renewsOn) : '';
    const renewalInterval = l.nextInterval ?? l.interval!;
    const next = `${money(total({ ...renewalAddOns(l), staffSeats: seats.value }, renewalInterval))}${billingIntervalSuffix[renewalInterval]}`;
    let message: string;
    if (added > 0 && !inTrial.value) {
      const now = addOnProration(l, added, seatPrice(l.interval!));
      message = `${staffCountLabel(added)} más desde ya. Hoy se cobran unos ${money(now)} con el método de pago guardado, la parte de lo que queda hasta el ${renewal}; desde la renovación pagarás ${next}.`;
    } else if (added > 0) {
      message = `${staffCountLabel(added)} más desde ya, sin cobro hasta que acabe la prueba: el primer cobro, el ${renewal}, será de ${next}.`;
    } else if (inTrial.value) {
      message = `Te quedas con ${staffCountLabel(seats.value)} desde ya. El primer cobro, el ${renewal}, será de ${next}.`;
    } else {
      message = `Mantienes ${staffCountLabel(l.staffSeats)} hasta la renovación del ${renewal}; desde entonces serán ${staffCountLabel(seats.value)} y pagarás ${next}.`;
    }
    const action = seatsAction.value;
    const title = action === 'Añadir' ? 'Añadir técnicos' : action === 'Quitar' ? 'Quitar técnicos' : 'Cambiar los técnicos de la renovación';
    if (!(await confirmDialog({ title, message, confirmLabel: action }))) return;

    busy.value = true;
    error.value = null;
    try {
      const { license: updated, chargedNowCents } = await api.licensing.changeStaffSeats(seats.value);
      license.value = updated;
      const after = updated.nextStaffSeats !== null ? ` hasta la renovación y ${updated.nextStaffSeats} después` : '';
      const charge = added > 0 ? chargeNotice(updated, chargedNowCents, currency.value) : '';
      notice.value = [`Listo: ${updated.clubName} tiene ${staffCountLabel(updated.staffSeats)}${after}.`, charge].filter(Boolean).join(' ');
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  // --- Facturación de una licencia ya contratada

  const upcomingInterval = computed(() => license.value?.nextInterval ?? license.value?.interval ?? null);

  async function changeInterval() {
    const l = license.value;
    if (!l || !upcomingInterval.value || interval.value === upcomingInterval.value) return;
    const ok = await confirmDialog({
      title: `Pasar a facturación ${billingIntervalLabels[interval.value].toLowerCase()}`,
      message: inTrial.value
        ? `El cambio es inmediato: el primer cobro, el ${formatDate(l.renewsOn!)}, será de ${money(total(renewalAddOns(l), interval.value))}.`
        : `Se aplica en la próxima renovación, el ${formatDate(l.renewsOn!)}: ese día se cobrarán ${money(total(renewalAddOns(l), interval.value))}.`,
      confirmLabel: 'Cambiar facturación',
    });
    if (!ok) return;
    busy.value = true;
    error.value = null;
    try {
      license.value = await api.licensing.changeRenewal(interval.value);
      notice.value = `Listo: la facturación pasa a ${billingIntervalLabels[interval.value].toLowerCase()}.`;
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  // --- Espacio de vídeo de cada equipo de una licencia ya contratada

  function onStorageChanged(updated: ClubLicenseDto, message: string) {
    license.value = updated;
    error.value = null;
    notice.value = message;
  }

  return {
    catalog,
    license,
    loading,
    error,
    notice,
    interval,
    busy,
    subscribed,
    resumable,
    resumeRenewal,
    checkingOut,
    checkoutSeats,
    openCheckout,
    checkout,
    seats,
    seatsTarget,
    seatsAction,
    saveSeats,
    upcomingInterval,
    changeInterval,
    onStorageChanged,
  };
}
