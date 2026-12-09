import { computed, ref, shallowRef, watch } from 'vue';
import { defineStore } from 'pinia';
import { api } from '@/api';
import { licenseEndingNotices, verificationNotice, type AccountNotice } from '@/utils/accountNotices';
import type { ClubLicenseDto } from '@/types/api';
import { useAccountVerificationStore } from './accountVerification';
import { useAuthStore } from './auth';

/**
 * Los avisos de la campanita que salen del estado de la cuenta y no del servidor (accountNotices.ts): están mientras
 * apliquen, arriba de todo. Como los del servidor, cuentan en el número de la campanita hasta que se abre; después siguen
 * en la lista sin contar. Lo visto se recuerda solo en esta página: al recargarla, lo que sigue pendiente vuelve a contar,
 * como volvía a salir la banda de antes.
 */
export const useAccountNoticesStore = defineStore('accountNotices', () => {
  const auth = useAuthStore();
  const verification = useAccountVerificationStore();

  // Las licencias de los clubes del técnico o del jugador; al club le avisa el servidor de la suya.
  const clubLicenses = shallowRef<readonly ClubLicenseDto[]>([]);

  async function loadLicenses() {
    if (!auth.isAuthenticated || auth.isClub) {
      clubLicenses.value = [];
      return;
    }
    try {
      clubLicenses.value = (await api.licensing.status()).licenses;
    } catch { /* sin estado de la licencia no se avisa de ella */ }
  }

  watch([() => auth.isAuthenticated, () => auth.account?.type], () => void loadLicenses(), { immediate: true });

  const notices = computed<AccountNotice[]>(() => {
    if (!auth.isAuthenticated) return [];
    const list: AccountNotice[] = [];
    if (verification.pending) list.push(verificationNotice(verification.email, verification.sentTo));
    if (!auth.isClub) list.push(...licenseEndingNotices(clubLicenses.value));
    return list;
  });

  const seenKeys = ref<ReadonlySet<string>>(new Set());
  const unseen = computed(() => notices.value.filter((n) => !seenKeys.value.has(n.key)));
  const unseenCount = computed(() => unseen.value.length);

  /** Los que se acaban de enseñar al abrir la campanita: dejan de contar. */
  function markSeen(keys: readonly string[]) {
    if (keys.every((k) => seenKeys.value.has(k))) return;
    seenKeys.value = new Set([...seenKeys.value, ...keys]);
  }

  /** Al abrir la campanita: la licencia del club puede haber cambiado (la petición va con caché de medio minuto). */
  async function refresh() {
    await loadLicenses();
  }

  // Otra cuenta en este navegador: lo visto por la anterior no vale.
  watch(() => auth.sessionKey, () => {
    seenKeys.value = new Set();
  });

  return { notices, unseen, unseenCount, markSeen, refresh };
});
