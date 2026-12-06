<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import { useRoute } from 'vue-router';
import AccountMenuPanel from '@/components/layout/account/AccountMenuPanel.vue';
import { focusMenuLevel } from '@/components/layout/account/menuKeys';
import type { AccountMenuEntry } from '@/components/layout/account/types';

// El menú de la cuenta en la cabecera: su botón (lo de dentro lo pone la cabecera: el escudo, la foto, el icono o
// «Administrador») despliega AccountMenuPanel debajo, pegado al borde derecho. Se cierra al elegir una opción, al navegar,
// al pulsar fuera o con Escape, que devuelve el foco al botón. Abierto con el teclado (Enter, espacio o flecha abajo), el
// foco pasa a la primera opción.
defineProps<{
  label: string;
  heading: string;
  detail?: string;
  entries: readonly AccountMenuEntry[];
  triggerClass?: string;
}>();
const emit = defineEmits<{ logout: [] }>();

const route = useRoute();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const box = ref<HTMLElement | null>(null);

async function show(focusFirst: boolean) {
  open.value = true;
  if (!focusFirst) return;
  await nextTick();
  focusMenuLevel(box.value?.querySelector<HTMLElement>('[data-menu-level]'));
}

function close(focusTrigger = false) {
  open.value = false;
  if (focusTrigger) trigger.value?.focus();
}

// Un clic de teclado llega con detail 0.
function onTriggerClick(event: MouseEvent) {
  if (open.value) close();
  else void show(event.detail === 0);
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' || open.value) return;
  event.preventDefault();
  void show(true);
}

// Escape, en todo el documento: con el ratón el foco puede no estar en el menú (la lista de un submenú que se cierra al
// pasar a otro se lo lleva). Dentro de un submenú, Escape solo cierra el submenú (no llega aquí).
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return;
  event.preventDefault();
  close(true);
});

function logout() {
  close();
  emit('logout');
}

watch(() => route.fullPath, () => close());
onClickOutside(root, () => close());
</script>

<template>
  <div ref="root" class="relative shrink-0">
    <button
      ref="trigger"
      type="button"
      :class="[triggerClass, open ? 'bg-surface-2' : '']"
      :title="label"
      :aria-label="label"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
    >
      <slot :open="open" />
    </button>

    <div v-if="open" ref="box" class="absolute right-0 top-full z-30 mt-2">
      <AccountMenuPanel :heading="heading" :detail="detail" :entries="entries" @done="close()" @logout="logout">
        <template v-if="$slots.avatar" #avatar><slot name="avatar" /></template>
      </AccountMenuPanel>
    </div>
  </div>
</template>
