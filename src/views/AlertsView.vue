<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AccountNoticeCard from '@/components/alerts/AccountNoticeCard.vue';
import AlertCard from '@/components/alerts/AlertCard.vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import type { ChoiceOption } from '@/components/ui/choice';
import EmptyState from '@/components/ui/EmptyState.vue';
import LoadError from '@/components/ui/LoadError.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import LoadingState from '@/components/ui/loading/LoadingState.vue';
import { useOpenAlert } from '@/composables/useOpenAlert';
import { useAccountNoticesStore } from '@/stores/accountNotices';
import { useAlertsStore } from '@/stores/alerts';
import { ALERT_FOCUS_QUERY } from '@/utils/alertKinds';

/**
 * «Avisos»: lo de la campanita, entero y en grande. Arriba, lo pendiente de la cuenta (verificarla, la prueba del club que
 * acaba), cada uno con lo que hay que hacer y su botón; debajo, los avisos del servidor, los que llegaron sin ver y los
 * anteriores, y cada uno lleva a lo que avisa. Entrar aquí es verlos: el número de la campanita se va, como al abrirla.
 * `?ver=` (la clave de uno de la cuenta o el id de uno del servidor) señala el que se pulsó y baja hasta él.
 */
const route = useRoute();
const store = useAlertsStore();
const notices = useAccountNoticesStore();
const openAlert = useOpenAlert();

type Filter = 'all' | 'unread';
const filter = ref<Filter>('all');
const unreadCount = computed(() => store.alerts.filter((a) => !a.read).length);
const filterOptions = computed<ChoiceOption<Filter>[]>(() => [
  { value: 'all', label: 'Todos', count: store.alerts.length },
  { value: 'unread', label: 'Sin leer', count: unreadCount.value },
]);
const listed = computed(() => (filter.value === 'unread' ? store.alerts.filter((a) => !a.read) : store.alerts));

// Los que llegaron sin ver mientras se está aquí: siguen en «Nuevos» aunque ya cuenten como vistos.
const arrivedFresh = ref<ReadonlySet<string>>(new Set());
const fresh = computed(() => listed.value.filter((a) => arrivedFresh.value.has(a.id)));
const earlier = computed(() => listed.value.filter((a) => !arrivedFresh.value.has(a.id)));

function seeAll() {
  notices.markSeen(notices.notices.map((n) => n.key));
  const ids = store.fresh.map((a) => a.id);
  if (ids.length === 0) return;
  arrivedFresh.value = new Set([...arrivedFresh.value, ...ids]);
  void store.markSeen(ids);
}

// Lo que ya hay se ve al momento; lo que trae la carga (y lo que llegue con la página abierta), al llegar.
seeAll();
void store.load();
void notices.refresh();
watch([() => store.fresh.length, () => notices.unseenCount], seeAll);

const markingAll = ref(false);
async function markAllRead() {
  markingAll.value = true;
  try {
    await store.markAllRead();
  } catch { /* si no llega, siguen sin leer y se puede volver a pulsar */ }
  finally {
    markingAll.value = false;
  }
}

const focusKey = computed(() => {
  const value = route.query[ALERT_FOCUS_QUERY];
  return typeof value === 'string' && value ? value : null;
});

// Baja hasta el señalado una vez, en cuanto está pintado: al montar la página (los avisos suelen estar ya cargados por la
// campanita) o cuando llega lo que faltaba. Si ya no está (se verificó la cuenta, se borró el aviso), empieza arriba.
let revealed: string | null = null;
function reveal() {
  const key = focusKey.value;
  if (!key || revealed === key) return;
  const target = [...document.querySelectorAll<HTMLElement>('[data-alert-key]')].find((el) => el.dataset.alertKey === key);
  if (target) {
    revealed = key;
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    target.focus({ preventScroll: true });
  } else if (store.loaded) {
    revealed = key;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}
onMounted(reveal);
watch([focusKey, () => store.loaded, () => store.alerts.length, () => notices.notices.length], reveal, { flush: 'post' });

const empty = computed(() => store.loaded && store.alerts.length === 0 && notices.notices.length === 0);
</script>

<template>
  <div class="mx-auto max-w-narrow">
    <PageHeader title="Avisos" subtitle="Lo que tienes pendiente y lo que te ha llegado. Pulsa un aviso para ir a donde está.">
      <template v-if="unreadCount" #actions>
        <button v-busy="markingAll" type="button" class="btn-secondary" :disabled="markingAll" @click="markAllRead">
          <Icon icon="check-double" class="h-3.5 w-3.5" />Marcar todo como leído
        </button>
      </template>
    </PageHeader>

    <EmptyState v-if="empty" icon="bell" title="No tienes avisos">
      Aquí te llegarán las convocatorias, las citaciones, las sanciones y lo que tengas pendiente en tu cuenta.
    </EmptyState>

    <template v-else>
      <section v-if="notices.notices.length" class="mb-8" aria-labelledby="alerts-account">
        <h2 id="alerts-account" class="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Tu cuenta</h2>
        <div class="space-y-3">
          <AccountNoticeCard v-for="notice in notices.notices" :key="notice.key" :notice="notice" :focused="focusKey === notice.key" />
        </div>
      </section>

      <LoadError v-if="!store.loaded && store.error" :message="store.error" :on-retry="store.load" />
      <LoadingState v-else-if="!store.loaded" label="Cargando tus avisos" shape="list" />

      <template v-else-if="store.alerts.length">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Lo que te ha llegado</h2>
          <ChoiceToggle v-model="filter" :options="filterOptions" label="Qué avisos" size="xs" />
        </div>
        <EmptyState v-if="listed.length === 0" compact>Los has leído todos.</EmptyState>
        <section v-if="fresh.length" class="mb-6" aria-labelledby="alerts-new">
          <h3 id="alerts-new" class="mb-2 text-sm font-semibold text-slate-900">Nuevos</h3>
          <ul class="space-y-3">
            <AlertCard v-for="alert in fresh" :key="alert.id" :alert="alert" fresh :focused="focusKey === alert.id" @open="openAlert" />
          </ul>
        </section>
        <section v-if="earlier.length" :aria-labelledby="fresh.length ? 'alerts-earlier' : undefined">
          <h3 v-if="fresh.length" id="alerts-earlier" class="mb-2 text-sm font-semibold text-slate-900">Anteriores</h3>
          <ul class="space-y-3">
            <AlertCard v-for="alert in earlier" :key="alert.id" :alert="alert" :fresh="false" :focused="focusKey === alert.id" @open="openAlert" />
          </ul>
        </section>
      </template>
    </template>
  </div>
</template>
