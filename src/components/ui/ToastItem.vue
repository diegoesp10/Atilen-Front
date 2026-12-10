<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useDocumentVisibility } from '@vueuse/core';
import type { Toast, ToastKind } from '@/composables/useToast';

/**
 * Un aviso flotante de la pila (ToastHost): su icono y color según el tipo, el texto y la X para cerrarlo. Se va solo
 * cuando acaba su tiempo, que se para mientras el ratón está encima, el foco del teclado dentro o la pestaña oculta: no
 * se escapa mientras se lee. La raya de abajo enseña lo que le queda (quien pide menos movimiento no la ve).
 */
const props = defineProps<{ toast: Toast }>();
const emit = defineEmits<{ dismiss: [id: number] }>();

const looks: Record<ToastKind, { box: string; icon: string; tone: string; bar: string; name: string }> = {
  success: { box: 'border-success-line bg-success-soft text-success-strong', icon: 'circle-check', tone: 'text-success', bar: 'bg-success', name: 'Hecho' },
  info: { box: 'border-info-line bg-info-soft text-info-strong', icon: 'circle-info', tone: 'text-info', bar: 'bg-info', name: 'Información' },
  warning: { box: 'border-warning-line bg-warning-soft text-warning-strong', icon: 'triangle-exclamation', tone: 'text-warning', bar: 'bg-warning', name: 'Aviso' },
  error: { box: 'border-danger-line bg-danger-soft text-danger-strong', icon: 'circle-xmark', tone: 'text-danger', bar: 'bg-danger', name: 'Error' },
};
const look = computed(() => looks[props.toast.kind]);

const root = useTemplateRef<HTMLElement>('root');
const hovered = ref(false);
const focused = ref(false);
const visibility = useDocumentVisibility();
const paused = computed(() => hovered.value || focused.value || visibility.value === 'hidden');

// Lo que le queda se descuenta solo mientras corre: al pararse se guarda y al seguir se retoma desde ahí.
let remainingMs = props.toast.durationMs ?? 0;
let startedAt = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

function run() {
  if (props.toast.durationMs === null || timer) return;
  startedAt = Date.now();
  timer = setTimeout(() => emit('dismiss', props.toast.id), Math.max(0, remainingMs));
}

function hold() {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  remainingMs -= Date.now() - startedAt;
}

watch(paused, (isPaused) => (isPaused ? hold() : run()));
onMounted(() => {
  if (!paused.value) run();
});
onBeforeUnmount(hold);

function onFocusOut(event: FocusEvent) {
  if (!root.value?.contains(event.relatedTarget as Node | null)) focused.value = false;
}
</script>

<template>
  <li
    ref="root"
    class="relative flex items-start gap-3 overflow-hidden rounded-xl border py-3 pl-3.5 pr-2 text-sm shadow-card"
    :class="look.box"
    :data-kind="toast.kind"
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focusin="focused = true"
    @focusout="onFocusOut"
  >
    <Icon :icon="look.icon" :title="look.name" class="mt-0.5 h-4 w-4 shrink-0" :class="look.tone" />
    <div class="min-w-0 flex-1 leading-snug wrap-anywhere">
      <p v-if="toast.title" class="font-semibold">{{ toast.title }}</p>
      <p :class="toast.title ? 'mt-0.5' : ''">{{ toast.message }}</p>
    </div>
    <button
      type="button"
      class="tap-target -my-1 shrink-0 rounded-md p-1.5 opacity-70 transition hover:bg-surface/60 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      aria-label="Cerrar el aviso"
      @click="emit('dismiss', toast.id)"
    >
      <Icon icon="xmark" class="h-3.5 w-3.5" />
    </button>
    <span
      v-if="toast.durationMs !== null"
      class="toast-time absolute inset-x-0 bottom-0 h-0.5 origin-left opacity-40 motion-reduce:hidden"
      :class="look.bar"
      :style="{ animationDuration: `${toast.durationMs}ms`, animationPlayState: paused ? 'paused' : 'running' }"
      aria-hidden="true"
    />
  </li>
</template>

<style scoped>
.toast-time {
  animation-name: toast-time;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@keyframes toast-time {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}
</style>
