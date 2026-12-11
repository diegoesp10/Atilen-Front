<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { useClubInviteRequired } from '@/composables/useClubInviteRequired';
import Alert from '@/components/ui/Alert.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import PlanCards from '@/components/licensing/PlanCards.vue';
import IndividualLicenseSection from '@/components/licensing/IndividualLicenseSection.vue';
import StaffSeatsStepper from '@/components/licensing/StaffSeatsStepper.vue';
import { billingIntervalLabels, formatDate, staffCountLabel } from '@/utils/format';
import ClubCheckoutModal from './plans/ClubCheckoutModal.vue';
import ClubLicenseCard from './plans/ClubLicenseCard.vue';
import HowItWorks from './plans/HowItWorks.vue';
import PlansFaq from './plans/PlansFaq.vue';
import PriceCalculator from './plans/PriceCalculator.vue';
import VideoStorageSection from './plans/VideoStorageSection.vue';
import { useLicensePlans } from './plans/useLicensePlans';

/**
 * Precios. Para cualquiera explica la licencia de club, lo que cuesta aparte cada equipo, las licencias de técnico y el
 * espacio de vídeo de cada equipo, y cómo funcionan la prueba y la renovación; para un club, además, contrata la licencia
 * y, una vez contratada, compra o quita técnicos y amplía el espacio de cada equipo. Con un periodo pagado, lo que se añade
 * se cobra al momento con el método de pago guardado, la parte que queda hasta la renovación.
 * Cada apartado va en `plans/`, con lo que sabe y hace la página en `useLicensePlans` y sus cuentas en `usePlanPricing`.
 */
const auth = useAuthStore();
// En la beta cerrada un club no se da de alta sin invitación: la prueba empieza pidiendo el piloto.
const clubInviteRequired = useClubInviteRequired();

const {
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
} = useLicensePlans();
</script>

<template>
  <div class="mx-auto max-w-medium">
    <!-- Cabecera -->
    <header class="text-center">
      <p class="eyebrow">Precios</p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Paga por el club y sus equipos, y añade técnicos cuando los necesites</h1>
      <p class="mx-auto mt-3 max-w-2xl text-sm text-slate-500 sm:text-base">
        La licencia de club es la cuenta del club con todas las herramientas: lleva la taquilla, los pases y los nombramientos y lo
        consulta todo. Lleva un equipo, y cada uno más se paga aparte; todos tienen su espacio de vídeo. Para que tu cuerpo técnico
        lleve las plantillas (agenda, convocatorias, actas internas…), añade licencias de técnico: mes a mes o una vez al año.
      </p>
      <div v-if="catalog" class="mt-4 flex flex-wrap justify-center gap-2 text-xs font-medium text-slate-600">
        <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1"><Icon icon="star" class="h-3 w-3 text-gold" />{{ catalog.trialDays }} días de prueba con {{ staffCountLabel(catalog.trialStaffSeats) }}</span>
        <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1"><Icon icon="credit-card" class="h-3 w-3 text-brand-500" />Sin tarjeta para probar</span>
        <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1"><Icon icon="rotate-right" class="h-3 w-3 text-brand-500" />Sin permanencia</span>
        <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1"><Icon icon="shield-halved" class="h-3 w-3 text-brand-500" />IVA incluido</span>
      </div>
    </header>

    <LoadingState v-if="loading && !catalog" label="Cargando los planes" shape="cards" :count="3" class="mt-8" />
    <Alert v-else-if="error && !catalog" kind="error" class="mt-8">{{ error }}</Alert>

    <template v-else-if="catalog">
      <Alert v-if="catalog.provider === 'mock'" kind="warning" class="mx-auto mt-6 max-w-4xl">
        <strong>Pagos simulados.</strong> La pasarela aún no está conectada: puedes recorrer todo el proceso, pero no se cobra nada.
      </Alert>

      <!-- Licencia del club: primer equipo y filiales -->
      <ClubLicenseCard v-if="auth.isClub && license" :license="license" :currency="catalog.currency" />

      <Alert v-if="notice" kind="success" class="mx-auto mt-4 max-w-4xl">{{ notice }}</Alert>
      <Alert v-if="error" kind="error" class="mx-auto mt-4 max-w-4xl">{{ error }}</Alert>

      <!-- Jugador o entrenador: su licencia individual (o que ya le cubre la de su club) -->
      <IndividualLicenseSection v-if="auth.isPlayer || auth.isCoach" :catalog="catalog" class="mx-auto mt-6 max-w-4xl" />

      <!-- Licencia de club y licencias de técnico -->
      <PlanCards v-model:interval="interval" :catalog="catalog" class="mt-8">
        <template #action="{ item }">
          <!-- Sin cuenta: empezar la prueba -->
          <template v-if="!auth.isAuthenticated">
            <RouterLink v-if="item === 'Club' && clubInviteRequired" :to="{ name: 'pilot' }" class="btn-primary w-full">
              Pide el piloto: {{ catalog.trialDays }} días gratis
            </RouterLink>
            <RouterLink v-else to="/registro" class="w-full" :class="item === 'Club' ? 'btn-primary' : 'btn-secondary'">
              {{ item === 'Club' ? `Empieza gratis ${catalog.trialDays} días` : `La prueba incluye ${staffCountLabel(catalog.trialStaffSeats)}` }}
            </RouterLink>
          </template>
          <!-- Técnico o jugador: la contrata el club -->
          <p v-else-if="!auth.isClub" class="rounded-lg bg-surface-2 px-3 py-2 text-center text-xs text-slate-500">
            {{ auth.isIndependent ? 'La contrata cada club para sus equipos.' : 'La licencia la contrata el club de tu equipo.' }}
          </p>
          <p v-else-if="!license" class="rounded-lg bg-surface-2 px-3 py-2 text-center text-xs text-slate-500">Tu club aún no tiene equipos: no hay licencia que contratar.</p>

          <!-- Licencia de club -->
          <template v-else-if="item === 'Club'">
            <template v-if="subscribed">
              <button v-if="interval === upcomingInterval" type="button" class="btn-secondary w-full" disabled>
                <Icon icon="check" class="h-3.5 w-3.5" />Contratada · {{ billingIntervalLabels[interval].toLowerCase() }}
              </button>
              <button v-else v-busy="busy" type="button" class="btn-primary w-full" :disabled="busy" @click="changeInterval">
                Pasar a facturación {{ billingIntervalLabels[interval].toLowerCase() }}
              </button>
            </template>
            <button v-else-if="resumable" v-busy="busy" type="button" class="btn-primary w-full" :disabled="busy" @click="resumeRenewal">
              <Icon icon="rotate-right" class="h-3.5 w-3.5" />Reactivar la renovación
            </button>
            <button v-else type="button" class="btn-primary w-full" :disabled="busy" @click="openCheckout">
              {{ license.status === 'Expired' ? 'Renovar la licencia de club' : 'Contratar la licencia de club' }}
            </button>
          </template>

          <!-- Licencias de técnico: solo con la de club contratada -->
          <div v-else-if="subscribed" class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <StaffSeatsStepper v-model="seats" :min="license.staffInUse" :max="catalog.maxStaffSeats" :disabled="busy" />
              <button v-busy="busy" type="button" class="btn-primary" :disabled="busy || seats === seatsTarget" @click="saveSeats">
                {{ seats === seatsTarget ? 'Guardar' : seatsAction }}
              </button>
            </div>
            <p class="text-xs text-slate-500">
              Tienes {{ staffCountLabel(license.staffSeats) }}<template v-if="license.nextStaffSeats !== null"> ({{ license.nextStaffSeats }} desde la renovación)</template>
              y {{ license.staffInUse }} {{ license.staffInUse === 1 ? 'nombrado' : 'nombrados' }}: no puedes bajar de ahí.
            </p>
          </div>
          <div v-else-if="resumable">
            <button type="button" class="btn-secondary w-full" disabled>Reactiva la renovación</button>
            <p class="mt-2 text-center text-xs text-slate-500">Con la renovación cancelada no se pueden cambiar los técnicos ({{ staffCountLabel(license.staffSeats) }} hasta el {{ formatDate(license.validUntil) }}).</p>
          </div>
          <div v-else>
            <button type="button" class="btn-secondary w-full" disabled>Primero, la licencia de club</button>
            <p class="mt-2 text-center text-xs text-slate-500">Al contratarla puedes añadir técnicos o hacerlo más adelante.</p>
          </div>
        </template>
      </PlanCards>

      <!-- Espacio de vídeo de cada equipo: lo incluido y las ampliaciones -->
      <VideoStorageSection :catalog="catalog" :license="auth.isClub ? license : null" :subscribed="subscribed" @changed="onStorageChanged" />

      <!-- Calculadora -->
      <PriceCalculator :catalog="catalog" />

      <!-- Sin club: jugadores y entrenadores por su cuenta -->
      <IndividualLicenseSection v-if="!auth.isAuthenticated" :catalog="catalog" class="mt-14" />

      <!-- Cómo funciona -->
      <HowItWorks :catalog="catalog" />

      <!-- Preguntas -->
      <PlansFaq :catalog="catalog" />
    </template>

    <!-- Resumen antes de ir a la pasarela -->
    <ClubCheckoutModal
      v-model:interval="interval"
      v-model:seats="checkoutSeats"
      :open="checkingOut"
      :license="license"
      :catalog="catalog"
      :busy="busy"
      @close="checkingOut = false"
      @confirm="checkout"
    />
  </div>
</template>
