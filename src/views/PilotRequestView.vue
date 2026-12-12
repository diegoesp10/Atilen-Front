<script setup lang="ts">
import { reactive, ref } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import AuthPanel from '@/components/layout/AuthPanel.vue';
import Alert from '@/components/ui/Alert.vue';
import EmailText from '@/components/ui/EmailText.vue';
import type { PilotRequestForm } from '@/types/api';

// «Pedir el piloto»: mientras la beta está cerrada, un club sin invitación cuenta quién es y cómo contestarle. La API
// responde lo mismo pase lo que pase (también si ya lo había pedido), así que el aviso no dice más. website es la trampa
// para robots: fuera de la vista y del tabulador, una persona nunca la rellena.
const roles = ['Presidencia', 'Coordinación', 'Dirección deportiva', 'Entrenador o entrenadora', 'Delegado o delegada'];

const form = reactive<PilotRequestForm>({ clubName: '', contactName: '', role: null, email: '', phone: null, teams: null, message: null, website: '' });
const loading = ref(false);
const error = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});
const sentTo = ref<string | null>(null);

const optional = (value: string | null) => value?.trim() || null;

async function submit() {
  loading.value = true;
  error.value = null;
  fieldErrors.value = {};
  const email = form.email.trim();
  try {
    await api.pilot.submit({
      ...form,
      clubName: form.clubName.trim(),
      contactName: form.contactName.trim(),
      email,
      role: optional(form.role),
      phone: optional(form.phone),
      teams: optional(form.teams),
      message: optional(form.message),
    });
    sentTo.value = email;
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fieldErrors).length) fieldErrors.value = e.fieldErrors;
    else error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthPanel title="Prueba Atilen con tu club" subtitle="La beta está cerrada: los clubes entran con una invitación. Cuéntanos quiénes sois y te escribimos.">
    <h1 class="text-3xl font-bold text-slate-900">Pedir el piloto</h1>

    <template v-if="sentTo">
      <p class="mt-1 text-sm text-slate-500">Solicitud recibida.</p>
      <div class="mt-6 space-y-4">
        <Alert kind="success">
          Gracias. Te escribiremos a <strong><EmailText :email="sentTo" /></strong> en unos días.
        </Alert>
        <ul class="space-y-2 text-sm text-slate-600">
          <li class="flex gap-2"><Icon icon="paper-plane" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />Si encaja, te mandamos el enlace de alta del club con la invitación puesta.</li>
          <li class="flex gap-2"><Icon icon="users" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />Con el club dado de alta, el cuerpo técnico y los jugadores entran con el código que les da el club.</li>
          <li class="flex gap-2"><Icon icon="clock" class="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />Si en una semana no sabes nada, mira en el correo no deseado.</li>
        </ul>
        <RouterLink to="/" class="btn-secondary w-full pointer-coarse:min-h-tap">Volver al inicio</RouterLink>
      </div>
    </template>

    <template v-else>
      <p class="mt-1 text-sm text-slate-500">Cuéntanos quién eres y cómo contestarte. Con la invitación, el club se da de alta y empieza la prueba gratis.</p>

      <form class="mt-6 space-y-4" novalidate @submit.prevent="submit">
        <Alert v-if="error" kind="error">{{ error }}</Alert>

        <div>
          <label class="label" for="pilot-club">Club</label>
          <input id="pilot-club" v-model="form.clubName" type="text" autocomplete="organization" maxlength="120" required class="input" />
          <p v-for="message in fieldErrors.clubName ?? []" :key="message" class="field-error">{{ message }}</p>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="pilot-name">Tu nombre</label>
            <input id="pilot-name" v-model="form.contactName" type="text" autocomplete="name" maxlength="120" required class="input" />
            <p v-for="message in fieldErrors.contactName ?? []" :key="message" class="field-error">{{ message }}</p>
          </div>
          <div>
            <label class="label" for="pilot-role">Cargo en el club <span class="font-normal text-slate-400">(opcional)</span></label>
            <input id="pilot-role" v-model="form.role" type="text" list="pilot-roles" maxlength="60" class="input" />
            <datalist id="pilot-roles">
              <option v-for="role in roles" :key="role" :value="role" />
            </datalist>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="pilot-email">Correo</label>
            <input id="pilot-email" v-model="form.email" type="email" autocomplete="email" maxlength="254" required class="input" />
            <p v-for="message in fieldErrors.email ?? []" :key="message" class="field-error">{{ message }}</p>
          </div>
          <div>
            <label class="label" for="pilot-phone">Teléfono <span class="font-normal text-slate-400">(opcional)</span></label>
            <input id="pilot-phone" v-model="form.phone" type="tel" autocomplete="tel" maxlength="30" class="input" />
            <p v-for="message in fieldErrors.phone ?? []" :key="message" class="field-error">{{ message }}</p>
          </div>
        </div>

        <div>
          <label class="label" for="pilot-teams">Equipos que lo usarían <span class="font-normal text-slate-400">(opcional)</span></label>
          <input id="pilot-teams" v-model="form.teams" type="text" maxlength="300" placeholder="Infantil A, Cadete B, Juvenil…" class="input" />
        </div>

        <div>
          <label class="label" for="pilot-message">Algo más <span class="font-normal text-slate-400">(opcional)</span></label>
          <textarea id="pilot-message" v-model="form.message" rows="3" maxlength="1000" class="input" />
          <p v-for="message in fieldErrors.message ?? []" :key="message" class="field-error">{{ message }}</p>
        </div>

        <div class="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
          <label for="pilot-website">No escribas aquí</label>
          <input id="pilot-website" v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" />
        </div>

        <p class="text-xs text-slate-500">
          Solo usamos estos datos para contestarte sobre el piloto y los borramos al año. Más en la
          <RouterLink :to="{ name: 'privacy' }" class="font-semibold text-accent-400 hover:underline">política de privacidad</RouterLink>.
        </p>

        <button
          v-busy="loading"
          type="submit"
          class="btn-primary w-full py-2.5"
          :disabled="loading || !form.clubName.trim() || !form.contactName.trim() || !form.email.trim()"
        >
          {{ loading ? 'Mandando…' : 'Pedir el piloto' }}
        </button>
      </form>
    </template>

    <p class="mt-6 text-center text-sm text-slate-500">
      ¿Ya tienes la invitación?
      <RouterLink :to="{ name: 'register' }" class="font-semibold text-accent-400 hover:underline">Dar de alta el club</RouterLink>
    </p>
  </AuthPanel>
</template>
