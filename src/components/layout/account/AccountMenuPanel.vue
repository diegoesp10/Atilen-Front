<script setup lang="ts">
import { ref } from 'vue';
import MenuSubmenu from '@/components/layout/account/MenuSubmenu.vue';
import { moveMenuFocus } from '@/components/layout/account/menuKeys';
import type { AccountMenuEntry } from '@/components/layout/account/types';
import FitText from '@/components/ui/FitText.vue';
import { CURRENT_LANGUAGE, LANGUAGE_OPTIONS, THEME_OPTIONS } from '@/components/settings/options';
import { useSettingsStore } from '@/stores/settings';

// Lo que hay dentro del menú de la cuenta, igual en el desplegable de la cabecera y en el menú ☰ (inline): quién eres
// (el email y, debajo, el nombre y el tipo de cuenta, cada uno en una sola línea que encoge la letra si no cabe; la foto
// va solo en el botón de la cabecera), las opciones propias de la cuenta, «Apariencia» (el tema), «Idioma» (de momento
// solo español) y «Cerrar sesión», en rojo, que la cabecera confirma antes de cerrar. `avatar`: un icono delante, como
// el candado del administrador.
const props = defineProps<{
  heading: string;
  detail?: string;
  entries: readonly AccountMenuEntry[];
  inline?: boolean;
}>();
const emit = defineEmits<{ done: []; logout: [] }>();

const settings = useSettingsStore();
const openSubmenu = ref<'theme' | 'language' | null>(null);

function setSubmenu(name: 'theme' | 'language', open: boolean) {
  if (open) openSubmenu.value = name;
  else if (openSubmenu.value === name) openSubmenu.value = null;
}

function choose(entry: AccountMenuEntry) {
  entry.action?.();
  emit('done');
}

function onKeydown(event: KeyboardEvent) {
  if (!props.inline) moveMenuFocus(event);
}
</script>

<template>
  <div
    data-menu-level
    :role="inline ? undefined : 'menu'"
    :aria-label="inline ? undefined : heading"
    :class="inline ? '' : 'menu-panel w-72'"
    @keydown="onKeydown"
  >
    <div class="flex items-center gap-2 px-3 py-2" :role="inline ? undefined : 'none'">
      <slot name="avatar" />
      <div class="min-w-0 flex-1">
        <FitText :text="heading" class="text-xs font-semibold text-slate-900" />
        <FitText v-if="detail" :text="detail" class="mt-0.5 text-2xs text-slate-500" />
      </div>
    </div>

    <template v-if="entries.length">
      <div class="menu-separator" :class="inline ? 'mx-0' : ''" role="separator" />
      <template v-for="entry in entries" :key="entry.label">
        <RouterLink v-if="entry.to" :to="entry.to" data-menu-item class="menu-item" :role="inline ? undefined : 'menuitem'" @click="choose(entry)">
          {{ entry.label }}
        </RouterLink>
        <button v-else type="button" data-menu-item class="menu-item" :role="inline ? undefined : 'menuitem'" @click="choose(entry)">
          {{ entry.label }}
        </button>
      </template>
    </template>

    <div class="menu-separator" :class="inline ? 'mx-0' : ''" role="separator" />
    <MenuSubmenu
      label="Apariencia"
      :options="THEME_OPTIONS"
      :model-value="settings.theme"
      :open="openSubmenu === 'theme'"
      :inline="inline"
      @update:model-value="settings.setTheme"
      @update:open="setSubmenu('theme', $event)"
    />
    <MenuSubmenu
      label="Idioma"
      :options="LANGUAGE_OPTIONS"
      :model-value="CURRENT_LANGUAGE"
      :open="openSubmenu === 'language'"
      :inline="inline"
      @update:open="setSubmenu('language', $event)"
    />

    <div class="menu-separator" :class="inline ? 'mx-0' : ''" role="separator" />
    <button
      type="button"
      data-menu-item
      class="menu-item text-danger hover:bg-danger/10 hover:text-danger focus-visible:bg-danger/10 focus-visible:text-danger"
      :role="inline ? undefined : 'menuitem'"
      @click="emit('logout')"
    >
      Cerrar sesión
    </button>
  </div>
</template>
