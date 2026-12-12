<script setup lang="ts">
import NoticeTag from '@/components/ui/NoticeTag.vue';
import type { NoticeKind } from '@/components/ui/notice';

/**
 * Un aviso dentro de la página: su rótulo arriba y debajo el texto, sobre gris. El color solo va en el rótulo: el texto
 * se lee igual en todos. `label` e `icon` concretan el rótulo; `size="xs"`, para huecos pequeños (una tarjeta, el pie de
 * una ventana). Se anuncia al momento (role="alert"); lo que no corre prisa lleva su role="status" desde fuera.
 */
withDefaults(defineProps<{ kind?: NoticeKind; label?: string; icon?: string; size?: 'sm' | 'xs' }>(), {
  kind: 'info',
  label: undefined,
  icon: undefined,
  size: 'sm',
});
</script>

<template>
  <div class="flex min-w-0 flex-col items-start text-left" role="alert" :data-kind="kind">
    <NoticeTag :kind="kind" :label="label" :icon="icon" />
    <div class="w-full min-w-0 border border-line bg-surface-3 text-slate-900 wrap-anywhere" :class="size === 'xs' ? 'px-2.5 py-2 text-xs leading-relaxed' : 'px-3.5 py-2.5 text-sm leading-relaxed'">
      <slot />
    </div>
  </div>
</template>
