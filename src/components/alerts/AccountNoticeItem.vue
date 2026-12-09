<script setup lang="ts">
import { ACCOUNT_NOTICE_ACTIONS } from '@/components/alerts/accountNoticeActions';
import InfoTip from '@/components/ui/InfoTip.vue';
import { alertsPageFor } from '@/utils/alertKinds';
import type { AccountNotice } from '@/utils/accountNotices';

/**
 * Un aviso de la campanita que sale del estado de la cuenta (verificarla, la prueba del club que acaba): como los del
 * servidor, con su etiqueta y su punto de nuevo. Pulsarlo lleva a su ficha en «Avisos»; lo que se puede hacer al momento
 * (pedir otro correo) y la «i» van por encima del enlace y no navegan.
 */
defineProps<{ notice: AccountNotice; fresh: boolean }>();
const emit = defineEmits<{ navigate: [] }>();
</script>

<template>
  <li class="relative flex gap-3 px-4 py-3 transition hover:bg-surface-2" :data-notice="notice.key">
    <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="fresh ? 'bg-danger' : 'bg-transparent'" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <div class="flex items-start justify-between gap-1">
        <!-- El enlace cubre todo el aviso (after:inset-0): se pulsa en cualquier parte, como los del servidor. -->
        <RouterLink
          :to="alertsPageFor(notice.key)"
          class="text-sm font-semibold text-slate-900 after:absolute after:inset-0"
          @click="emit('navigate')"
        >{{ notice.title }}</RouterLink>
        <InfoTip v-if="notice.help" :label="notice.help.label" class="relative z-10 -my-1.5 -mr-2">{{ notice.help.text }}</InfoTip>
      </div>
      <p class="mt-0.5 inline-flex items-center gap-1 text-2xs font-medium uppercase tracking-wide text-accent-400">
        <Icon :icon="notice.icon" class="h-2.5 w-2.5" />{{ notice.label }}
      </p>
      <p class="mt-0.5 text-xs leading-relaxed text-slate-600 wrap-anywhere">{{ notice.message }}</p>
      <component :is="ACCOUNT_NOTICE_ACTIONS[notice.action]" v-if="notice.action" class="relative z-10 mt-2" />
    </div>
  </li>
</template>
