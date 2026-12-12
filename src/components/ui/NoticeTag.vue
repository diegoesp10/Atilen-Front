<script setup lang="ts">
import { noticeLooks, type NoticeKind } from '@/components/ui/notice';

/**
 * El rótulo que encabeza un aviso: icono y palabra («Error», «Aviso», «Hecho»…) sobre color macizo. `label` e `icon` lo
 * cambian por algo más concreto («En pausa», «Te toca a ti»). Va pegado a la esquina de su texto y solo se corta por la
 * derecha; con `inline`, suelto en una línea y cortado por los dos lados. Los lectores de pantalla oyen «Error: …».
 */
withDefaults(defineProps<{ kind: NoticeKind; label?: string; icon?: string; inline?: boolean }>(), { label: undefined, icon: undefined, inline: false });
</script>

<template>
  <span
    class="tag-text inline-flex max-w-full items-center gap-1.5 py-[0.1875rem] text-xs leading-tight"
    :class="[noticeLooks[kind].tag, inline ? 'slant shrink-0 px-3' : 'slant-end pl-2.5 pr-4']"
  >
    <Icon :icon="icon ?? noticeLooks[kind].icon" class="h-3 w-3 shrink-0" aria-hidden="true" /><span>{{ label ?? noticeLooks[kind].label }}<span class="sr-only">: </span></span>
  </span>
</template>
