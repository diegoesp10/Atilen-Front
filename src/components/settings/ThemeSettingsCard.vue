<script setup lang="ts">
import { computed } from 'vue';
import ChoiceToggle from '@/components/ui/ChoiceToggle.vue';
import { THEME_OPTIONS } from '@/components/settings/options';
import { useSettingsStore, type ThemePreference } from '@/stores/settings';

// Tema de la app (se guarda en el dispositivo): lo usan «Configuración» (club, cuerpo técnico y administrador) y «Mi perfil»
// del jugador. Con sesión también se cambia en «Apariencia» del menú de la cuenta; sin sesión, con el sol o la luna de la
// cabecera (ThemeToggle).
const settings = useSettingsStore();

const descriptions: Record<ThemePreference, string> = {
  light: 'Fondo claro, para trabajar de día o con mucha luz.',
  dark: 'Fondo oscuro, el tema por defecto de Atilen.',
  system: 'Sigue la preferencia de tu dispositivo y cambia con ella.',
};

const theme = computed({
  get: () => settings.theme,
  set: (value: ThemePreference) => settings.setTheme(value),
});
</script>

<template>
  <section class="card">
    <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon icon="palette" class="h-4 w-4 text-slate-500" />Apariencia</h2>
    <p class="mt-1 text-sm text-slate-500">Elige el tema de la aplicación. Se guarda en este dispositivo.</p>

    <ChoiceToggle v-model="theme" :options="THEME_OPTIONS" label="Tema" min-item="6.5rem" class="mt-4" />

    <p class="mt-3 text-sm text-slate-600">{{ descriptions[settings.theme] }}</p>
    <p class="mt-1 text-xs text-slate-500">Tema en uso: <strong>{{ settings.isDark ? 'oscuro' : 'claro' }}</strong>.</p>
  </section>
</template>
