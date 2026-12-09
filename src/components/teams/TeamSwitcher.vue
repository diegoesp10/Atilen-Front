<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import Badge from '@/components/ui/Badge.vue';
import TeamCrest from '@/components/teams/TeamCrest.vue';
import { focusMenuLevel, moveMenuFocus } from '@/components/layout/account/menuKeys';
import type { Tone } from '@/utils/format';

/** Un equipo del selector (o, con `id` null, todos a la vez). */
export interface TeamSwitcherOption {
  id: string | null;
  name: string;
  shortName?: string | null;
  crestUrl?: string | null;
  /** Un icono en vez del escudo (todos los equipos). */
  icon?: string;
  /** Debajo del nombre: su liga, cuántos equipos son... */
  caption?: string | null;
  /** A la derecha, en una pastilla: «Abierta», «3 sin apuntar». */
  status?: { label: string; tone: Tone; live?: boolean } | null;
}

/**
 * Elegir el equipo con el que se trabaja en una página (la taquilla): un botón grande con el escudo, el nombre y su liga
 * que despliega la lista de equipos, cada uno con su estado. Debajo de la lista, el hueco `footer` (añadir equipos).
 * Teclado como el menú de la cuenta: Enter, espacio o flecha abajo lo abren con el foco en el elegido; flechas, Inicio y
 * Fin se mueven; Escape lo cierra y devuelve el foco al botón.
 */
const props = withDefaults(defineProps<{ options: TeamSwitcherOption[]; modelValue: string | null; label?: string }>(), {
  label: 'Cambiar de equipo',
});
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);

const current = computed(() => props.options.find((o) => o.id === props.modelValue) ?? props.options[0] ?? null);

async function show(focusChosen: boolean) {
  open.value = true;
  if (!focusChosen) return;
  await nextTick();
  focusMenuLevel(panel.value);
}

function close(focusTrigger = false) {
  open.value = false;
  if (focusTrigger) trigger.value?.focus();
}

// Un clic de teclado llega con detail 0: entonces el foco pasa a la lista.
function onTriggerClick(event: MouseEvent) {
  if (open.value) close();
  else void show(event.detail === 0);
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' || open.value) return;
  event.preventDefault();
  void show(true);
}

function choose(option: TeamSwitcherOption) {
  close(true);
  if (option.id !== props.modelValue) emit('update:modelValue', option.id);
}

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !open.value) return;
  event.preventDefault();
  close(true);
});
onClickOutside(root, () => close());
</script>

<template>
  <div ref="root" class="relative min-w-0">
    <button
      ref="trigger"
      type="button"
      class="group flex w-full min-w-0 items-center gap-3 rounded-xl p-1.5 pr-3 text-left transition hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
      :class="open ? 'bg-surface-2' : ''"
      :title="label"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
    >
      <template v-if="current">
        <span v-if="current.icon" class="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-500" aria-hidden="true">
          <Icon :icon="current.icon" class="h-6 w-6" />
        </span>
        <TeamCrest v-else :src="current.crestUrl" :name="current.name" :short-name="current.shortName" size="lg" shape="tile" decorative />
        <span class="min-w-0 flex-1">
          <span class="block text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">Equipo</span>
          <span class="block break-words font-display text-xl font-bold leading-tight text-slate-900">{{ current.name }}</span>
          <span v-if="current.caption" class="block break-words text-xs text-slate-500">{{ current.caption }}</span>
        </span>
      </template>
      <span class="sr-only">{{ label }}</span>
      <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-slate-500 transition group-hover:text-slate-900" aria-hidden="true">
        <Icon icon="chevron-down" class="h-3.5 w-3.5 transition-transform" :class="open ? 'rotate-180' : ''" />
      </span>
    </button>

    <!-- Un solo nivel de menú para la lista y el pie: las flechas pasan de un equipo al enlace de abajo (que lleva
         data-menu-item) sin salir del panel. En el móvil, tan ancho como el botón (nunca se sale de la pantalla); desde
         sm, de ancho fijo. -->
    <div
      v-if="open"
      ref="panel"
      role="menu"
      :aria-label="label"
      data-menu-level
      class="menu-panel absolute inset-x-0 top-full z-30 mt-2 sm:right-auto sm:w-[26rem]"
      @keydown="moveMenuFocus"
    >
      <div class="max-h-[min(26rem,calc(100dvh-12rem))] overflow-y-auto">
        <button
          v-for="option in options"
          :key="option.id ?? 'all'"
          type="button"
          role="menuitemradio"
          :aria-checked="option.id === modelValue"
          data-menu-item
          class="menu-item"
          :class="option.id === modelValue ? 'bg-brand-500/10 text-slate-900' : ''"
          @click="choose(option)"
        >
          <span v-if="option.icon" class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-500/10 text-brand-500" aria-hidden="true">
            <Icon :icon="option.icon" class="h-3.5 w-3.5" />
          </span>
          <TeamCrest v-else :src="option.crestUrl" :name="option.name" :short-name="option.shortName" size="sm" decorative />
          <!-- La pastilla va al lado del nombre si caben los dos y, si no (el móvil), debajo: el nombre nunca se queda en
               una columna estrecha. -->
          <span class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <span class="min-w-0 grow basis-44">
              <span class="block break-words font-medium text-slate-900">{{ option.name }}</span>
              <span v-if="option.caption" class="block break-words text-xs text-slate-500">{{ option.caption }}</span>
            </span>
            <Badge v-if="option.status" :tone="option.status.tone" class="shrink-0 whitespace-nowrap">
              <span v-if="option.status.live" class="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" />{{ option.status.label }}
            </Badge>
          </span>
          <Icon v-if="option.id === modelValue" icon="check" class="h-3.5 w-3.5 shrink-0 text-brand-500" />
        </button>
      </div>
      <template v-if="$slots.footer">
        <div class="menu-separator" role="separator" />
        <slot name="footer" :close="close" />
      </template>
    </div>
  </div>
</template>
