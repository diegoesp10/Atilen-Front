<script setup lang="ts">
import { ACCOUNT_NOTICE_ACTIONS } from '@/components/alerts/accountNoticeActions';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { AccountNotice } from '@/utils/accountNotices';

/**
 * La ficha de un aviso de la cuenta en la página «Avisos»: lo mismo que en la campanita y, además, lo que hay que hacer
 * paso a paso, con su botón al pie. El porqué sigue tras la «i». `focused`: es el que se pulsó en la campanita.
 */
defineProps<{ notice: AccountNotice; focused: boolean }>();
</script>

<template>
  <article
    class="card flex gap-4 scroll-mt-24 outline-none transition-shadow"
    :class="focused ? 'ring-2 ring-accent-400' : ''"
    :data-alert-key="notice.key"
    :aria-labelledby="`notice-${notice.key}`"
    tabindex="-1"
  >
    <span class="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-info-soft text-info-strong min-[22rem]:grid" aria-hidden="true">
      <Icon :icon="notice.icon" class="h-4 w-4" />
    </span>
    <div class="min-w-0 flex-1">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="inline-flex items-center gap-1 text-2xs font-medium uppercase tracking-wide text-accent-400">
            <Icon :icon="notice.icon" class="h-2.5 w-2.5 min-[22rem]:hidden" />{{ notice.label }}
          </p>
          <h3 :id="`notice-${notice.key}`" class="text-base font-semibold text-slate-900">{{ notice.title }}</h3>
        </div>
        <InfoTip v-if="notice.help" :label="notice.help.label" class="-mr-2 -mt-1">{{ notice.help.text }}</InfoTip>
      </div>
      <p class="mt-1 text-sm leading-relaxed text-slate-600 wrap-anywhere">{{ notice.message }}</p>
      <ol class="mt-3 space-y-2" aria-label="Qué hacer">
        <li v-for="(step, i) in notice.steps" :key="i" class="flex gap-2.5 text-sm text-slate-700">
          <span class="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface-2 text-2xs font-bold text-slate-600" aria-hidden="true">{{ i + 1 }}</span>
          <span class="min-w-0 wrap-anywhere">{{ step }}</span>
        </li>
      </ol>
      <component :is="ACCOUNT_NOTICE_ACTIONS[notice.action]" v-if="notice.action" class="mt-4" />
    </div>
  </article>
</template>
