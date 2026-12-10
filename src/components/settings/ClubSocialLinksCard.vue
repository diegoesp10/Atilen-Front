<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { api } from '@/api';
import { ApiError, errorMessage } from '@/api/http';
import ClubSocialLinks from '@/components/clubs/ClubSocialLinks.vue';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import { useAuthStore } from '@/stores/auth';
import type { ClubSocialLinksDto } from '@/types/api';
import { EMPTY_SOCIAL_LINKS, SOCIAL_NETWORKS, socialLinkList, type SocialNetworkKey } from '@/utils/socialLinks';

/**
 * «Redes sociales» del perfil del club: su web, Instagram, X, Facebook, TikTok y YouTube. Vale el enlace del perfil o solo
 * el usuario; la API lo guarda en la dirección https de cada red y sale en la ficha pública de sus equipos.
 */
const auth = useAuthStore();

const saved = computed<ClubSocialLinksDto>(() => auth.club?.socialLinks ?? EMPTY_SOCIAL_LINKS);
const toForm = (links: ClubSocialLinksDto) =>
  Object.fromEntries(SOCIAL_NETWORKS.map((n) => [n.key, links[n.key] ?? ''])) as Record<SocialNetworkKey, string>;

const form = reactive(toForm(saved.value));
const saving = ref(false);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});

const dirty = computed(() => SOCIAL_NETWORKS.some((n) => form[n.key].trim() !== (saved.value[n.key] ?? '')));
// Si la cuenta se vuelve a cargar (otra pestaña, renovar la sesión) y aquí no se ha tocado nada, se queda con lo guardado.
watch(saved, (links) => {
  if (!saving.value && !dirty.value) Object.assign(form, toForm(links));
});

const savedCount = computed(() => socialLinkList(saved.value).length);
const publicTeam = computed(() => auth.club?.teams[0] ?? null);

async function submit() {
  if (saving.value) return;
  saving.value = true;
  error.value = null;
  notice.value = null;
  fieldErrors.value = {};
  try {
    const body = Object.fromEntries(SOCIAL_NETWORKS.map((n) => [n.key, form[n.key].trim() || null])) as unknown as ClubSocialLinksDto;
    const links = await api.clubs.setSocialLinks(body);
    if (auth.account?.club) auth.account.club.socialLinks = links;
    Object.assign(form, toForm(links));
    notice.value = socialLinkList(links).length
      ? 'Guardadas: ya salen en la ficha de tus equipos.'
      : 'Sin redes: la ficha de tus equipos ya no enseña ninguna.';
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fieldErrors).length) fieldErrors.value = e.fieldErrors;
    else error.value = errorMessage(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section class="card">
    <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900">
        Redes sociales
        <InfoTip label="Dónde salen las redes sociales del club">
          Salen en la ficha de cada uno de tus equipos, que puede ver cualquiera, también sin cuenta. Pega el enlace de vuestro
          perfil (con o sin «https://») o escribe solo el usuario: se guarda la dirección de cada red. Deja vacía la que no
          uséis.
        </InfoTip>
      </h2>
      <RouterLink
        v-if="publicTeam && savedCount"
        :to="{ name: 'team', params: { teamId: publicTeam.teamId } }"
        class="text-sm font-medium text-accent-400 hover:underline"
      >
        Ver la ficha pública
      </RouterLink>
    </div>

    <ClubSocialLinks :links="saved" class="mt-3" />

    <Alert v-if="error" kind="error" class="mt-4">{{ error }}</Alert>
    <Alert v-else-if="notice" kind="success" class="mt-4">{{ notice }}</Alert>

    <form class="mt-4 grid grid-cols-1 gap-4 @container" novalidate @submit.prevent="submit">
      <div class="grid grid-cols-1 gap-4 @xl:grid-cols-2">
        <div v-for="network in SOCIAL_NETWORKS" :key="network.key" class="min-w-0">
          <label class="label flex items-center gap-2" :for="`club-social-${network.key}`">
            <Icon :icon="network.icon" class="h-4 w-4 shrink-0 text-slate-500" />{{ network.label }}
          </label>
          <input
            :id="`club-social-${network.key}`"
            v-model="form[network.key]"
            type="text"
            inputmode="url"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            maxlength="500"
            class="input"
            :placeholder="network.placeholder"
            :aria-invalid="fieldErrors[network.key] ? 'true' : undefined"
            :aria-describedby="fieldErrors[network.key] ? `club-social-${network.key}-error` : undefined"
          />
          <p v-if="fieldErrors[network.key]" :id="`club-social-${network.key}-error`" class="field-error">{{ fieldErrors[network.key]?.[0] }}</p>
        </div>
      </div>
      <div>
        <button v-busy="saving" type="submit" class="btn-primary" :disabled="saving || !dirty">
          {{ saving ? 'Guardando…' : 'Guardar las redes' }}
        </button>
      </div>
    </form>
  </section>
</template>
