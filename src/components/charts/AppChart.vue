<script setup lang="ts">
import { computed, defineAsyncComponent, h, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import type { EChartsOption } from 'echarts';
import { resolveChartSource, type ChartSize, type ChartSource } from '@/charts/layout';
import { CHART_THEMES } from '@/charts/theme';
import { useSettingsStore } from '@/stores/settings';

// ECharts (~260 KB) se descarga y se registra cuando se monta el primer gráfico, no al cargar la página que lo
// contiene: la página se pinta sin esperarlo y, mientras llega, el hueco con el alto del gráfico brilla como el resto de
// la carga (.skeleton), desde el primer momento.
const skeleton = { render: () => h('div', { class: 'skeleton h-full w-full rounded-lg' }) };
const VChart = defineAsyncComponent({
  loader: async () => {
    const [{ setupCharts }, { default: component }] = await Promise.all([import('@/charts/setup'), import('vue-echarts')]);
    setupCharts();
    return component;
  },
  loadingComponent: skeleton,
  delay: 0,
});

const props = withDefaults(
  defineProps<{
    /** La opción de ECharts, o cómo se calcula con lo que mide la caja (para adaptarse al móvil). */
    option: ChartSource<EChartsOption>;
    /** Alto del gráfico en píxeles, o cómo se calcula con el ancho de la caja. */
    height?: ChartSource<number>;
    /** Descripción para lectores de pantalla. */
    label?: string;
  }>(),
  { height: 300, label: 'Gráfico' },
);

const settings = useSettingsStore();
// Al cambiar de tema se vuelve a montar el gráfico con el tema de ECharts correspondiente.
const theme = computed(() => CHART_THEMES[settings.resolvedTheme]);

// El ancho va por tramos de 8 px: cada opción nueva se dibuja desde cero (con su animación), y al estirar la ventana no
// tiene que repetirse a cada píxel; entre tramo y tramo, ECharts solo reescala.
const WIDTH_STEP_PX = 8;
const box = ref<HTMLElement | null>(null);
const { width } = useElementSize(box);
const measuredWidth = computed(() => Math.floor(width.value / WIDTH_STEP_PX) * WIDTH_STEP_PX);
const px = computed(() => resolveChartSource(props.height, { width: measuredWidth.value, height: 0 }));
const size = computed<ChartSize>(() => ({ width: measuredWidth.value, height: px.value }));
// Hasta medir la caja no se dibuja: así nunca se ve un instante la forma ancha en un móvil.
const resolved = computed(() => (size.value.width > 0 ? resolveChartSource(props.option, size.value) : null));
</script>

<template>
  <div ref="box" class="w-full" role="img" :aria-label="label" :style="{ height: `${px}px` }">
    <VChart
      v-if="resolved"
      :key="theme"
      :option="resolved"
      :theme="theme"
      :autoresize="{ throttle: 120 }"
      :style="{ height: `${px}px` }"
      class="w-full"
    />
    <component :is="skeleton" v-else />
  </div>
</template>
