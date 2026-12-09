<script setup lang="ts">
import { computed } from 'vue';
import Badge from '@/components/ui/Badge.vue';
import type { AlertDto } from '@/types/api';
import { alertDaysLeft, alertKind, remainingLabel } from '@/utils/alertKinds';
import { formatDate, formatKickoff } from '@/utils/format';

/**
 * Un aviso del servidor en la página «Avisos», entero y sin recortar: de qué es, cuándo llegó, hasta qué día vale y si ya
 * no aplica. Pulsarlo lleva a lo que avisa, como en la campanita; uno que no lleva a ninguna página se lee aquí y no se
 * pulsa. `fresh`: llegó sin ver; `focused`: el que se pulsó en la campanita.
 */
const props = defineProps<{ alert: AlertDto; fresh: boolean; focused: boolean }>();
const emit = defineEmits<{ open: [alert: AlertDto] }>();

const kind = computed(() => alertKind(props.alert.kind));
const daysLeft = computed(() => (props.alert.resolved ? null : alertDaysLeft(props.alert)));
</script>

<template>
  <li>
    <component
      :is="alert.link ? 'button' : 'div'"
      :type="alert.link ? 'button' : undefined"
      :tabindex="alert.link ? undefined : -1"
      class="card flex w-full gap-4 scroll-mt-24 text-left outline-none transition"
      :class="[
        alert.link ? 'hover:border-accent-400/60 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-brand-400' : '',
        focused ? 'ring-2 ring-accent-400' : '',
        alert.resolved ? 'opacity-70' : '',
      ]"
      :data-alert-key="alert.id"
      @click="alert.link && emit('open', alert)"
    >
      <span class="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 text-slate-600 min-[22rem]:grid" aria-hidden="true">
        <Icon :icon="kind.icon" class="h-4 w-4" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span class="inline-flex items-center gap-1 text-2xs font-medium uppercase tracking-wide text-accent-400">
            <Icon :icon="kind.icon" class="h-2.5 w-2.5 min-[22rem]:hidden" />{{ kind.label }}
          </span>
          <span class="flex flex-wrap items-center gap-1.5">
            <Badge v-if="fresh && !alert.read" tone="red">Nuevo</Badge>
            <Badge v-if="alert.resolved" tone="green">Resuelto</Badge>
            <Badge v-else-if="daysLeft !== null" :tone="daysLeft <= 5 ? 'red' : 'amber'">{{ remainingLabel(daysLeft) }}</Badge>
          </span>
        </span>
        <span class="mt-0.5 block text-base font-semibold text-slate-900 wrap-anywhere">{{ alert.title }}</span>
        <span class="mt-1 block text-sm leading-relaxed text-slate-600 wrap-anywhere">{{ alert.message }}</span>
        <span class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400">
          <span>{{ formatKickoff(alert.createdAt) }}<template v-if="alert.dueOn"> · último día {{ formatDate(alert.dueOn) }}</template></span>
          <span v-if="alert.link" class="inline-flex items-center gap-1 font-semibold text-accent-400">Ir al aviso<Icon icon="chevron-right" class="h-2.5 w-2.5" /></span>
        </span>
      </span>
    </component>
  </li>
</template>
