import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import { centsToEuros, eurosToCents } from '@/components/passes/passes';
import { confirmDialog } from '@/composables/useConfirm';
import { useAlertsStore } from '@/stores/alerts';
import type { ClubPassRequestDto } from '@/types/api';
import { approvePriceInvalid, suggestedFor, type ApproveForm } from './clubPasses';

interface PassRequestsOptions {
  /** El aviso de error de la página. */
  error: Ref<string | null>;
  /** Lo que se está guardando (el id de la solicitud). */
  busy: Ref<string | null>;
  /** Sin la cuenta de cobro activa, el porqué de que el pase solo pueda ser gratis. */
  freeOnly: Ref<string | null>;
}

/**
 * Las solicitudes de pase: las pendientes y las decididas, aprobar una (con su formulario: qué incluye, si se puede
 * descargar el vídeo y a qué precio, que se sugiere solo mientras no se toque) y rechazarla.
 */
export function usePassRequests({ error, busy, freeOnly }: PassRequestsOptions) {
  const requests = shallowRef<ClubPassRequestDto[]>([]);
  const pending = computed(() => requests.value.filter((r) => r.status === 'Pending'));
  const decided = computed(() => requests.value.filter((r) => r.status !== 'Pending'));

  const approving = ref<string | null>(null);
  const form = ref<ApproveForm>({ sheet: true, video: false, download: false, price: '0', touched: false });

  // Sin la cuenta de cobro activa, el pase de una solicitud solo puede ser gratis.
  const approvePrice = (r: ClubPassRequestDto) => (freeOnly.value ? '0' : centsToEuros(suggestedFor(r, form.value.sheet, form.value.video)));

  function startApprove(r: ClubPassRequestDto) {
    approving.value = r.id;
    form.value.sheet = r.wantsSheet;
    form.value.video = r.wantsVideo && r.hasVideo;
    form.value.download = false;
    form.value.touched = false;
    form.value.price = approvePrice(r);
  }

  watch(() => [form.value.sheet, form.value.video], () => {
    if (!form.value.video) form.value.download = false;
    const r = requests.value.find((x) => x.id === approving.value);
    if (r && !form.value.touched) form.value.price = approvePrice(r);
  });

  async function loadRequests() {
    requests.value = await api.passes.clubRequests();
  }

  async function approve(r: ClubPassRequestDto) {
    const cents = eurosToCents(form.value.price);
    if (approvePriceInvalid(form.value.price, freeOnly.value) || cents === null || (!form.value.sheet && !form.value.video)) return;
    busy.value = r.id;
    error.value = null;
    try {
      await api.passes.approve(r.id, { includesSheet: form.value.sheet, includesVideo: form.value.video, allowsDownload: form.value.download, priceCents: cents });
      approving.value = null;
      await loadRequests();
      void useAlertsStore().load();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  async function reject(r: ClubPassRequestDto) {
    if (!(await confirmDialog({ title: 'Rechazar la solicitud', message: `${r.requesterName} verá que la has rechazado y podrá volver a pedirlo.`, confirmLabel: 'Rechazar', danger: true }))) return;
    busy.value = r.id;
    error.value = null;
    try {
      await api.passes.reject(r.id);
      await loadRequests();
      void useAlertsStore().load();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }

  return { pending, decided, approving, form, startApprove, approve, reject, loadRequests };
}
