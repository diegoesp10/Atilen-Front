<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useSwipe } from '@vueuse/core';
import { toDateKey } from '@/utils/format';
import { dayLabel, fromDateKey, monthTitle, monthWeeks, type CalendarDot } from './calendarMonth';

/**
 * El mes en el móvil, como el del Calendario del iPhone: los días del mes con un punto de color por cada cosa que hay
 * (como mucho tres; con más, un «+»), hoy con el número en color y el día elegido en un círculo relleno. Se pasa de mes
 * deslizando a los lados o con las flechas de arriba (las del calendario); con el teclado, las flechas mueven el día.
 */
const props = defineProps<{
  /** Un día cualquiera del mes (AAAA-MM-DD). */
  month: string;
  selected: string;
  dots: Record<string, CalendarDot[]>;
}>();
const emit = defineEmits<{ select: [day: string]; shift: [delta: number] }>();

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MAX_DOTS = 3;

const weeks = computed(() => monthWeeks(props.month));
const today = toDateKey(new Date());
const dotsOf = (day: string) => props.dots[day] ?? [];

function label(day: string) {
  const dots = dotsOf(day);
  return dots.length ? `${dayLabel(day)}: ${dots.map((d) => d.label).join(', ')}` : `${dayLabel(day)}: nada`;
}

function dayClass(day: string) {
  if (day === props.selected) return 'bg-action font-semibold text-white';
  if (day === today) return 'font-semibold text-action';
  return 'text-slate-800';
}

const root = ref<HTMLElement | null>(null);
useSwipe(root, {
  threshold: 40,
  onSwipeEnd: (_event, direction) => {
    if (direction === 'left') emit('shift', 1);
    else if (direction === 'right') emit('shift', -1);
  },
});

// Teclado: las flechas mueven el día elegido (de semana en semana arriba y abajo) y el foco va con él.
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
async function onKeydown(event: KeyboardEvent) {
  const step = STEPS[event.key];
  if (step === undefined) return;
  event.preventDefault();
  const date = fromDateKey(props.selected);
  date.setDate(date.getDate() + step);
  emit('select', toDateKey(date));
  await nextTick();
  root.value?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
}
</script>

<template>
  <div ref="root" class="touch-pan-y select-none px-1 pb-2 pt-1">
    <div class="grid grid-cols-7 text-center text-2xs font-semibold text-slate-500" aria-hidden="true">
      <span v-for="weekday in WEEKDAYS" :key="weekday" class="py-1.5">{{ weekday }}</span>
    </div>
    <div role="grid" :aria-label="monthTitle(month)" @keydown="onKeydown">
      <div v-for="(week, w) in weeks" :key="w" role="row" class="grid grid-cols-7">
        <template v-for="(day, d) in week" :key="day ?? `hueco-${w}-${d}`">
          <span v-if="!day" role="gridcell" />
          <button
            v-else
            type="button"
            role="gridcell"
            class="flex min-h-12 flex-col items-center gap-1 rounded-lg pb-1.5 pt-1 transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-action"
            :aria-selected="day === selected"
            :aria-current="day === today ? 'date' : undefined"
            :aria-label="label(day)"
            :tabindex="day === selected ? 0 : -1"
            @click="emit('select', day)"
          >
            <span class="grid h-8 w-8 place-items-center rounded-full text-sm tabular-nums" :class="dayClass(day)">{{ Number(day.slice(8)) }}</span>
            <span class="flex h-1.5 items-center gap-0.5" aria-hidden="true">
              <span v-for="dot in dotsOf(day).slice(0, MAX_DOTS)" :key="dot.key" class="h-1.5 w-1.5 rounded-full" :class="dot.color" />
              <span v-if="dotsOf(day).length > MAX_DOTS" class="text-2xs font-bold leading-none text-slate-500">+</span>
            </span>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
