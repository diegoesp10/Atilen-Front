<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import { useRoute } from 'vue-router';
import Badge from '@/components/ui/Badge.vue';
import { useAdminSessionStore } from '@/stores/adminSession';

/**
 * La cuenta del administrador en la cabecera: «Administrador», que despliega «Actualizar» (en la página de administración,
 * vuelve a cargar sus datos), «Ajustes» (el tema de la app) y «Cerrar sesión». Sin el nombre del usuario.
 */
const emit = defineEmits<{ logout: [] }>();

const admin = useAdminSessionStore();
const route = useRoute();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);

const onAdminPage = computed(() => route.name === 'jobs');

function close(focusTrigger = false) {
  open.value = false;
  if (focusTrigger) trigger.value?.focus();
}

function refresh() {
  close();
  admin.requestRefresh();
}

function logout() {
  close();
  emit('logout');
}

watch(() => route.fullPath, () => close());
onClickOutside(root, () => close());
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape' && open.value) close(true);
});
</script>

<template>
  <div ref="root" class="relative shrink-0">
    <button
      ref="trigger"
      type="button"
      class="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-2 py-1 text-sm text-slate-700 transition hover:bg-surface-2"
      :class="open ? 'bg-surface-2' : ''"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-controls="admin-account-menu"
      @click="open = !open"
    >
      <Icon icon="lock" class="h-3.5 w-3.5 shrink-0 text-accent-400" />
      <Badge tone="red" class="shrink-0">Administrador</Badge>
      <Icon icon="chevron-down" class="h-3 w-3 shrink-0 text-slate-500 transition-transform" :class="open ? 'rotate-180' : ''" />
    </button>

    <div
      v-if="open"
      id="admin-account-menu"
      role="menu"
      aria-label="Administrador"
      class="absolute right-0 z-30 mt-2 min-w-[12rem] overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-card"
    >
      <button v-if="onAdminPage" type="button" role="menuitem" class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-surface-2" @click="refresh">
        <Icon icon="rotate-right" class="h-3.5 w-3.5 shrink-0 text-slate-500" />Actualizar
      </button>
      <RouterLink :to="{ name: 'settings' }" role="menuitem" class="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-surface-2" @click="close()">
        <Icon icon="gear" class="h-3.5 w-3.5 shrink-0 text-slate-500" />Ajustes
      </RouterLink>
      <div class="my-1 border-t border-line" role="none" />
      <button type="button" role="menuitem" class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-surface-2" @click="logout">
        <Icon icon="right-from-bracket" class="h-3.5 w-3.5 shrink-0 text-slate-500" />Cerrar sesión
      </button>
    </div>
  </div>
</template>
