<script setup lang="ts">
import { computed } from 'vue';
import type { LicensingCatalogDto } from '@/types/api';
import { formatPrice } from '@/utils/format';
import { planFaqs } from './planFaqs';

/** «Preguntas frecuentes» de «Precios»: cada una se despliega. */
const props = defineProps<{ catalog: LicensingCatalogDto }>();

const faqs = computed(() => planFaqs(props.catalog, (cents) => formatPrice(cents, props.catalog.currency)));
</script>

<template>
  <section class="mx-auto mt-14 max-w-3xl">
    <h2 class="text-center text-2xl font-bold text-slate-900">Preguntas frecuentes</h2>
    <div class="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
      <details v-for="item in faqs" :key="item.q" class="group px-5 py-4">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-slate-900">
          {{ item.q }}
          <Icon icon="chevron-down" class="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-open:rotate-180" />
        </summary>
        <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ item.a }}</p>
      </details>
    </div>
  </section>
</template>
