<script setup lang="ts">
import type { Component } from 'vue';
import ResendVerificationAction from '@/components/alerts/ResendVerificationAction.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { AccountNotice, AccountNoticeAction } from '@/utils/accountNotices';

/**
 * Un aviso de la campanita que sale del estado de la cuenta (verificarla, la prueba del club que acaba): como los del
 * servidor, con su etiqueta y su punto de nuevo, pero no lleva a otra página: lo que hay que hacer va en el propio aviso.
 */
defineProps<{ notice: AccountNotice; fresh: boolean }>();

const actions: Record<AccountNoticeAction, Component> = {
  'resend-verification': ResendVerificationAction,
};
</script>

<template>
  <li class="flex gap-3 px-4 py-3" :data-notice="notice.key">
    <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="fresh ? 'bg-danger' : 'bg-transparent'" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <div class="flex items-start justify-between gap-1">
        <p class="text-sm font-semibold text-slate-900">{{ notice.title }}</p>
        <InfoTip v-if="notice.help" :label="notice.help.label" class="-my-1.5 -mr-2">{{ notice.help.text }}</InfoTip>
      </div>
      <p class="mt-0.5 inline-flex items-center gap-1 text-2xs font-medium uppercase tracking-wide text-accent-400">
        <Icon :icon="notice.icon" class="h-2.5 w-2.5" />{{ notice.label }}
      </p>
      <p class="mt-0.5 text-xs leading-relaxed text-slate-600 wrap-anywhere">{{ notice.message }}</p>
      <component :is="actions[notice.action]" v-if="notice.action" class="mt-2" />
    </div>
  </li>
</template>
