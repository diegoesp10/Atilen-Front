<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '@/api';
import { errorMessage } from '@/api/http';
import Alert from '@/components/ui/Alert.vue';
import { confirmDialog } from '@/composables/useConfirm';
import type { ClubLicenseDto, LicensingCatalogDto, TeamStorageDto } from '@/types/api';
import { billingIntervalSuffix, formatDate, formatPrice, formatStorage, storagePacksLabel } from '@/utils/format';
import StaffSeatsStepper from './StaffSeatsStepper.vue';
import { addOnProration, chargeNotice, priceOf, renewalAddOns, storagePacksNeeded, subscriptionPrice } from './plans';

/**
 * Ampliar o reducir el espacio de vídeo de un equipo del club, con la licencia de club contratada y renovándose (quien la
 * usa lo comprueba; si no, enseña StoragePacksBlocked). Lo decide el club: lo que se añade vale ya y, con un periodo
 * pagado, se cobra al momento la parte que queda hasta la renovación (en la prueba, nada; si el club aún tiene pagadas
 * ampliaciones que quitó a otro equipo, se usan esas); lo que se quita baja el espacio del equipo ya y se deja de pagar en
 * la renovación. Nunca por debajo de lo que ocupan sus vídeos (la API lo vuelve a comprobar).
 */
const props = defineProps<{ license: ClubLicenseDto; catalog: LicensingCatalogDto; team: TeamStorageDto }>();
const emit = defineEmits<{ changed: [license: ClubLicenseDto, notice: string] }>();

const storage = computed(() => props.license.storage);
const packs = ref(0);
watch(() => props.team.packs, (value) => { packs.value = value; }, { immediate: true });

const min = computed(() => Math.min(storagePacksNeeded(props.team, storage.value), props.catalog.maxStoragePacks));
const renewalInterval = computed(() => props.license.nextInterval ?? props.license.interval ?? 'Monthly');
const inTrial = computed(() => !props.license.paidUntil);
const money = (cents: number) => formatPrice(cents, props.catalog.currency);
const gb = (count: number) => `${storage.value.includedGb + count * storage.value.packGb} GB`;
// Ampliaciones de todo el club con el cambio: las que pagará la licencia desde la renovación.
const clubPacks = computed(() => storage.value.teams.reduce((sum, t) => sum + (t.teamId === props.team.teamId ? packs.value : t.packs), 0));
const action = computed(() => (packs.value > props.team.packs ? 'Ampliar' : 'Reducir'));

const busy = ref(false);
const error = ref<string | null>(null);

function confirmMessage(): string {
  const l = props.license;
  const name = props.team.teamName;
  const renewal = l.renewsOn ? formatDate(l.renewsOn) : '';
  const next = `${money(subscriptionPrice(props.catalog, renewalInterval.value, { ...renewalAddOns(l), storagePacks: clubPacks.value }))}${billingIntervalSuffix[renewalInterval.value]}`;
  // Lo que se paga de más: las ampliaciones del club por encima de las que ya están pagadas en este periodo.
  const billedMore = Math.max(0, clubPacks.value - storage.value.packs);
  if (packs.value < props.team.packs) {
    return inTrial.value
      ? `El espacio de ${name} se queda en ${gb(packs.value)} desde ya. El primer cobro, el ${renewal}, será de ${next}.`
      : `El espacio de ${name} se queda en ${gb(packs.value)} desde ya y lo que quitas se deja de pagar en la renovación del ${renewal}: desde entonces pagarás ${next}.`;
  }
  const more = `${name} pasa a ${gb(packs.value)} desde ya (${storagePacksLabel(packs.value - props.team.packs)} más).`;
  if (billedMore === 0) return `${more} Usa ampliaciones que ya están pagadas hasta la renovación: hoy no se cobra nada y desde el ${renewal} pagarás ${next}.`;
  if (inTrial.value) return `${more} Sin cobro hasta que acabe la prueba: el primer cobro, el ${renewal}, será de ${next}.`;
  const now = addOnProration(l, billedMore, priceOf(props.catalog.storagePack, l.interval!));
  return `${more} Hoy se cobran unos ${money(now)} con el método de pago guardado, la parte de lo que queda hasta el ${renewal}; desde la renovación pagarás ${next}.`;
}

async function save() {
  if (packs.value === props.team.packs) return;
  const title = action.value === 'Ampliar' ? `Ampliar el espacio de ${props.team.teamName}` : `Reducir el espacio de ${props.team.teamName}`;
  if (!(await confirmDialog({ title, message: confirmMessage(), confirmLabel: action.value }))) return;

  const added = packs.value > props.team.packs;
  busy.value = true;
  error.value = null;
  try {
    const { license, chargedNowCents } = await api.licensing.changeTeamStoragePacks(props.team.teamId, packs.value);
    const team = license.storage.teams.find((t) => t.teamId === props.team.teamId);
    const space = team ? ` tiene ${formatStorage(team.limitBytes)} de espacio de vídeo` : ' tiene su espacio cambiado';
    const charge = added ? chargeNotice(license, chargedNowCents, props.catalog.currency) : '';
    const reduced = !added && license.storage.nextPacks !== null ? 'Lo que has quitado se deja de pagar en la renovación.' : '';
    emit('changed', license, [`Listo: ${props.team.teamName}${space}.`, charge, reduced].filter(Boolean).join(' '));
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="mt-3 border-t border-line pt-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="min-w-0 text-xs text-slate-500">
        <strong class="font-semibold text-slate-800">{{ gb(packs) }}</strong> · {{ storage.includedGb }} GB incluidos<template v-if="packs > 0"> + {{ storagePacksLabel(packs) }}</template>
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <StaffSeatsStepper
          v-model="packs"
          :min="min"
          :max="catalog.maxStoragePacks"
          :disabled="busy"
          :label="`Ampliaciones de espacio de ${team.teamName}`"
          minus-label="Quitar una ampliación"
          plus-label="Añadir una ampliación"
        />
        <button v-busy="busy" type="button" class="btn-primary btn-sm" :disabled="busy || packs === team.packs" @click="save">
          {{ packs === team.packs ? 'Guardar' : action }}
        </button>
      </div>
    </div>
    <p v-if="min > 0" class="mt-2 text-xs text-slate-500">
      <Icon icon="lock" class="mr-1 h-3 w-3" />Sus vídeos ocupan {{ formatStorage(team.usedBytes) }}: necesita al menos {{ gb(min) }} y no se puede
      bajar de ahí. Para reducirlo más, su cuerpo técnico tiene que borrar antes desde el partido los vídeos que ya no necesitéis.
    </p>
    <Alert v-if="error" kind="error" class="mt-3">{{ error }}</Alert>
  </div>
</template>
