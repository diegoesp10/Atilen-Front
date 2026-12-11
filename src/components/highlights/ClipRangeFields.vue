<script setup lang="ts">
import { formatClipLength } from '@/components/highlights/highlights';
import type { ClipRange } from '@/composables/useClipRange';

/**
 * Inicio y final de una jugada del vídeo del partido, con «Aquí» para marcar el momento que se está viendo, lo que dura
 * y «Ver el tramo». El estado y las reglas son de useClipRange: aquí solo se enseña (lo usan el editor de jugadas
 * destacadas y las jugadas que se adjuntan a la nota de un árbitro). idPrefix hace únicos los campos de la página. Lo que
 * se escribe en los campos vuelve con v-model:start-text y v-model:end-text: quien tiene el tramo lo cambia.
 */
defineProps<{ range: ClipRange; idPrefix: string }>();
const startText = defineModel<string>('startText', { required: true });
const endText = defineModel<string>('endText', { required: true });
</script>

<template>
  <div>
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="min-w-0">
        <label class="label" :for="`${idPrefix}-start`">Inicio</label>
        <div class="flex gap-2">
          <input
            :id="`${idPrefix}-start`"
            v-model="startText"
            class="input min-w-0 flex-1 font-figures tabular-nums"
            inputmode="decimal"
            placeholder="mm:ss,d"
            autocomplete="off"
            @blur="range.read('start')"
            @keydown.enter.prevent="range.read('start')"
          />
          <button type="button" class="btn-secondary btn-sm shrink-0" :disabled="!range.canMark" title="El momento del vídeo que se está viendo" @click="range.markStart()">
            <Icon icon="location-dot" class="mr-1.5 h-3 w-3" />Aquí
          </button>
        </div>
      </div>
      <div class="min-w-0">
        <label class="label" :for="`${idPrefix}-end`">Final</label>
        <div class="flex gap-2">
          <input
            :id="`${idPrefix}-end`"
            v-model="endText"
            class="input min-w-0 flex-1 font-figures tabular-nums"
            inputmode="decimal"
            placeholder="mm:ss,d"
            autocomplete="off"
            @blur="range.read('end')"
            @keydown.enter.prevent="range.read('end')"
          />
          <button type="button" class="btn-secondary btn-sm shrink-0" :disabled="!range.canMark" title="El momento del vídeo que se está viendo" @click="range.markEnd()">
            <Icon icon="location-dot" class="mr-1.5 h-3 w-3" />Aquí
          </button>
        </div>
      </div>
    </div>

    <div v-if="range.length != null" class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span class="text-slate-600">Dura <strong class="font-figures tabular-nums text-slate-900">{{ formatClipLength(range.length) }}</strong></span>
      <button type="button" class="btn-ghost btn-sm px-2 py-0.5" :disabled="!range.canMark || !!range.problem" @click="range.preview()">
        <Icon icon="play" class="mr-1 h-2.5 w-2.5" />Ver el tramo
      </button>
      <span v-if="range.problem" class="text-danger" role="alert">{{ range.problem }}</span>
    </div>
  </div>
</template>
