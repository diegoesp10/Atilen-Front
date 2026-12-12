<script setup lang="ts">
/**
 * Las personas que han entrado y lo recaudado. Cada cifra va siempre entera y en una línea: en los móviles más estrechos la
 * letra baja de tamaño, para que el símbolo del euro no caiga debajo. `large`, con la taquilla abierta.
 */
withDefaults(defineProps<{ people: string; revenue: string; large?: boolean }>(), { large: false });
</script>

<template>
  <div class="@container">
    <div class="flex justify-between gap-3">
      <div>
        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">Personas</p>
        <p
          class="whitespace-nowrap font-figures text-3xl font-extrabold tabular-nums text-slate-900"
          :class="{ '@min-[16rem]:text-4xl @lg:text-5xl': large }"
        >
          {{ people }}
        </p>
      </div>
      <div class="text-right">
        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">Recaudado</p>
        <p
          class="whitespace-nowrap font-figures text-xl font-extrabold tabular-nums text-slate-900 @min-[16rem]:text-2xl"
          :class="{ '@lg:text-4xl': large }"
        >
          {{ revenue }}
        </p>
      </div>
    </div>
  </div>
</template>
