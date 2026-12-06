<script setup lang="ts">
import { computed } from 'vue';
import { useSettingsStore } from '@/stores/settings';

// Cambio de tema de quien visita sin sesión: el sol con el oscuro puesto (pasar a claro) y la luna con el claro. Con
// cuenta el tema se elige en «Apariencia» de su configuración, que ofrece además «Como el sistema». `icon` es el botón de la
// cabecera; `row`, la línea del menú de hamburguesa.
withDefaults(defineProps<{ variant?: 'icon' | 'row' }>(), { variant: 'icon' });

const settings = useSettingsStore();
const target = computed(() => (settings.isDark ? 'claro' : 'oscuro'));
const icon = computed(() => (settings.isDark ? 'sun' : 'moon'));
</script>

<template>
  <button
    v-if="variant === 'icon'"
    type="button"
    class="btn-ghost shrink-0 px-2"
    :title="`Cambiar al tema ${target}`"
    :aria-label="`Cambiar al tema ${target}`"
    @click="settings.toggleTheme()"
  >
    <Icon :icon="icon" class="h-4 w-4" />
  </button>
  <button
    v-else
    type="button"
    class="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-surface-2"
    @click="settings.toggleTheme()"
  >
    <Icon :icon="icon" class="h-3.5 w-3.5 shrink-0 text-slate-500" />Tema {{ target }}
  </button>
</template>
