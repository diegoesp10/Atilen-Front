<script setup lang="ts">
import NoticeTag from '@/components/ui/NoticeTag.vue';
import type { NoticeKind } from '@/components/ui/notice';

/**
 * Un aviso a todo lo ancho, bajo la cabecera: vale para toda la página (el modo administrador, una temporada pasada, la
 * licencia caducada). Como Alert, el color solo va en el rótulo; `action` es el enlace o el botón del final.
 */
defineProps<{ kind: NoticeKind; label: string; icon?: string }>();
</script>

<template>
  <div class="border-b border-line bg-surface-3 text-sm text-slate-900" :data-kind="kind">
    <div class="mx-auto flex w-full max-w-page flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2 max-[360px]:px-2 sm:px-6 lg:px-10">
      <NoticeTag inline :kind="kind" :label="label" :icon="icon" />
      <p class="min-w-0 wrap-anywhere">
        <slot /><template v-if="$slots.action">{{ ' ' }}<slot name="action" /></template>
      </p>
    </div>
  </div>
</template>
