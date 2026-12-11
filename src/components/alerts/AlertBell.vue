<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import AccountNoticeItem from '@/components/alerts/AccountNoticeItem.vue';
import { useOpenAlert } from '@/composables/useOpenAlert';
import { useKeepToastsOffTop } from '@/composables/useToastPlacement';
import { useAccountNoticesStore } from '@/stores/accountNotices';
import { useAlertsStore } from '@/stores/alerts';
import type { AlertDto } from '@/types/api';
import { alertDaysLeft, alertKind, remainingLabel } from '@/utils/alertKinds';
import { formatDate, formatKickoff } from '@/utils/format';

/**
 * Campanita de la cabecera: avisos de la app (licencia y solicitudes del club; convocatorias de partido y citaciones a
 * entrenar del jugador; ausencias a entrenamientos y convocatorias por enviar para el cuerpo técnico). Cada aviso dice de
 * qué es: partido o entrenamiento no se mezclan. Arriba de todo, los que salen del estado de la cuenta mientras apliquen
 * (verificarla, con «Mandarlo otra vez»; la prueba del club que acaba): ya no van en bandas bajo la cabecera.
 *
 * Todos se pulsan: los del servidor llevan a lo que avisan (la convocatoria, la sanción...) y los de la cuenta a su ficha
 * en «Avisos», la página con todos, a la que lleva también el pie del panel.
 *
 * Solo lo nuevo: al abrirla, lo que no se había visto sale y queda visto (el número se va); mientras sigue abierta se
 * enseña, y la próxima vez ya no está aquí, solo en «Avisos» («Ver todos los avisos»).
 */
const store = useAlertsStore();
const notices = useAccountNoticesStore();
const openAlertPage = useOpenAlert();

const open = ref(false);
// En el móvil el panel se abre bajo la cabecera, donde salen los avisos flotantes: mientras está abierto, salen abajo.
useKeepToastsOffTop(open);
const root = useTemplateRef<HTMLElement>('root');
// Las explicaciones «i» de los avisos y los avisos flotantes van en <body>: pulsar en ellos (cerrar el «Correo enviado»)
// no es pulsar fuera.
onClickOutside(root, () => { open.value = false; }, { ignore: ['[data-popover]', '[data-toast-host]'] });
// Con una explicación «i» abierta, Escape cierra solo esa.
onKeyStroke('Escape', (event) => {
  if (!event.defaultPrevented) open.value = false;
});

const badge = computed(() => store.unread + notices.unseenCount);
// Los avisos de la cuenta que eran nuevos al abrirla: son los que salen, con su punto, hasta que se cierra.
const freshNotices = ref<ReadonlySet<string>>(new Set());
const shownNotices = computed(() => notices.notices.filter((n) => freshNotices.value.has(n.key)));

function seeNotices() {
  const keys = notices.unseen.map((n) => n.key);
  if (keys.length === 0) return;
  freshNotices.value = new Set([...freshNotices.value, ...keys]);
  notices.markSeen(keys);
}

// Uno que llega con la campanita abierta ya se está viendo.
watch(() => notices.unseenCount, () => {
  if (open.value) seeNotices();
});

// Los del servidor nuevos en esta apertura: siguen aunque ya estén vistos, hasta que se cierre.
const shownIds = ref<Set<string>>(new Set());
const shown = computed(() => store.alerts.filter((a) => shownIds.value.has(a.id)));
// Sin nada nuevo, si hay avisos de antes se dice que están en «Avisos».
const hasOlder = computed(() => store.alerts.length > 0 || notices.notices.length > 0);

function keepShown(alerts: readonly AlertDto[]) {
  if (alerts.length === 0) return;
  shownIds.value = new Set([...shownIds.value, ...alerts.map((a) => a.id)]);
}

async function toggle() {
  open.value = !open.value;
  if (!open.value) return;
  shownIds.value = new Set();
  freshNotices.value = new Set();
  seeNotices();
  void notices.refresh();
  keepShown(store.fresh);
  await store.load();
  if (!open.value) return;
  keepShown(store.fresh);
  const unseen = store.alerts.filter((a) => shownIds.value.has(a.id) && !a.seen).map((a) => a.id);
  void store.markSeen(unseen);
}

function close() {
  open.value = false;
}

async function openAlert(alert: AlertDto) {
  close();
  await openAlertPage(alert);
}

const daysLeft = (alert: AlertDto) => alertDaysLeft(alert);
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      class="btn-ghost relative px-2"
      :aria-label="badge ? `Avisos: ${badge} sin leer` : 'Avisos'"
      :aria-expanded="open"
      aria-haspopup="dialog"
      @click="toggle"
    >
      <Icon icon="bell" class="h-4 w-4" />
      <span
        v-if="badge"
        class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-solid px-1 text-2xs font-bold leading-none text-white"
      >{{ badge > 9 ? '9+' : badge }}</span>
    </button>

    <!-- En el móvil el panel se fija bajo la cabecera, centrado y con margen a los dos lados, para que no se salga por la
         izquierda (la campana no siempre va en el borde), y sin bajar hasta la barra de abajo. Desde sm cuelga de la campana. -->
    <div
      v-if="open"
      class="fixed left-3 right-3 top-[calc(4.5rem+var(--safe-top))] z-30 mx-auto max-w-md overflow-hidden rounded-xl border border-line bg-surface shadow-card sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mx-0 sm:mt-2 sm:w-[22rem] sm:max-w-none"
      role="dialog"
      aria-label="Avisos"
    >
      <div class="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <p class="font-semibold text-slate-900">Avisos</p>
      </div>

      <div class="max-h-[min(24rem,calc(100dvh-9rem-var(--tab-bar-h,0px)))] overflow-y-auto">
        <p v-if="shown.length === 0 && shownNotices.length === 0" class="px-4 py-6 text-center text-sm text-slate-500">
          {{ hasOlder ? 'No tienes avisos nuevos. Los de antes, en «Ver todos los avisos».' : 'No tienes avisos.' }}
        </p>
        <ul class="divide-y divide-line">
          <AccountNoticeItem v-for="notice in shownNotices" :key="notice.key" :notice="notice" fresh @navigate="close" />
          <li v-for="alert in shown" :key="alert.id">
            <button type="button" class="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-surface-2" @click="openAlert(alert)">
              <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="alert.read ? 'bg-transparent' : 'bg-danger'" aria-hidden="true" />
              <span class="min-w-0 flex-1">
                <span class="flex items-baseline justify-between gap-2">
                  <span class="text-sm font-semibold text-slate-900">{{ alert.title }}</span>
                  <span v-if="alert.resolved" class="shrink-0 text-2xs font-medium text-success">Resuelto</span>
                  <span
                    v-else-if="daysLeft(alert) !== null"
                    class="shrink-0 text-2xs font-semibold"
                    :class="daysLeft(alert)! <= 5 ? 'text-danger' : 'text-warning'"
                  >{{ remainingLabel(daysLeft(alert)!) }}</span>
                </span>
                <span class="mt-0.5 inline-flex items-center gap-1 text-2xs font-medium uppercase tracking-wide text-accent-400">
                  <Icon :icon="alertKind(alert.kind).icon" class="h-2.5 w-2.5" />{{ alertKind(alert.kind).label }}
                </span>
                <span class="mt-0.5 block text-xs leading-relaxed text-slate-600">{{ alert.message }}</span>
                <span class="mt-1 block text-2xs text-slate-400">
                  {{ formatKickoff(alert.createdAt) }}<template v-if="alert.dueOn"> · último día {{ formatDate(alert.dueOn) }}</template>
                </span>
              </span>
            </button>
          </li>
        </ul>
      </div>
      <RouterLink
        :to="{ name: 'alerts' }"
        class="flex items-center justify-center gap-1.5 border-t border-line px-4 py-2.5 text-xs font-semibold text-accent-400 transition hover:bg-surface-2"
        @click="close"
      >Ver todos los avisos<Icon icon="chevron-right" class="h-2.5 w-2.5" /></RouterLink>
    </div>
  </div>
</template>
