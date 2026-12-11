<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import CollapseRegion from '@/components/ui/collapse/CollapseRegion.vue';
import CollapseToggle from '@/components/ui/collapse/CollapseToggle.vue';
import { usePanelCollapse } from '@/composables/usePanelCollapse';

/**
 * Una tarjeta de panel: título (con su `eyebrow` encima si lo lleva), lo de la derecha del título (`aside`: cifras,
 * enlaces, la «i») y el contenido. Con `collapseKey` se pliega pulsando el título y lo recuerda este navegador; lo de
 * `aside` sigue a la vista plegado, y `collapsed` añade un resumen que solo sale plegado. Plegada se queda con su alto
 * (self-start): en una rejilla no se estira al de la tarjeta de al lado. Sin `collapseKey`, la misma tarjeta de siempre.
 */
const props = withDefaults(
  defineProps<{
    title?: string;
    eyebrow?: string;
    collapseKey?: string | null;
    headingId?: string;
    titleClass?: string;
    tag?: 'section' | 'article';
  }>(),
  { title: '', eyebrow: undefined, collapseKey: null, headingId: undefined, titleClass: 'font-semibold text-slate-900', tag: 'section' },
);

const root = ref<HTMLElement | null>(null);
const { collapsible, open, toggle, expand, bodyId } = usePanelCollapse(() => props.collapseKey, root);
const ownId = useId();
const titleId = computed(() => props.headingId ?? `${ownId}-title`);

defineExpose({ expand });
</script>

<template>
  <component
    :is="tag"
    ref="root"
    class="card"
    :class="collapsible && !open ? 'self-start' : ''"
    :aria-labelledby="titleId"
    :data-collapsed="collapsible && !open ? '' : undefined"
  >
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div class="min-w-0 flex-1 basis-48">
        <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
        <h2 :id="titleId" :class="[titleClass, eyebrow ? 'mt-1' : '']">
          <CollapseToggle v-if="collapsible" :open="open" :controls="bodyId" @toggle="toggle"><slot name="title">{{ title }}</slot></CollapseToggle>
          <slot v-else name="title">{{ title }}</slot>
        </h2>
      </div>
      <div v-if="collapsible && !open && $slots.collapsed" class="flex flex-wrap items-center gap-2 text-sm text-slate-600"><slot name="collapsed" /></div>
      <slot name="aside" />
    </div>
    <CollapseRegion :id="bodyId" :open="open" :collapsible="collapsible"><slot /></CollapseRegion>
  </component>
</template>
