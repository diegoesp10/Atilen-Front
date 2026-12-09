<script setup lang="ts">
import type { LicensingCatalogDto } from '@/types/api';
import { staffCountLabel } from '@/utils/format';

/** «Cómo funciona» en cuatro pasos: probar, contratar, añadir técnicos y equipos, y cancelar sin permanencia. */
defineProps<{ catalog: LicensingCatalogDto }>();
</script>

<template>
  <section class="mt-14">
    <h2 class="text-center text-2xl font-bold text-slate-900">Cómo funciona</h2>
    <ol class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <li class="card">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/15 font-figures text-sm font-bold text-brand-500">1</span>
        <h3 class="mt-3 font-semibold text-slate-900">Pruébalo gratis</h3>
        <p class="mt-1 text-sm text-slate-500">Al dar de alta el club empiezan {{ catalog.trialDays }} días con todo, {{ staffCountLabel(catalog.trialStaffSeats) }} y {{ catalog.includedStorageGb }} GB de vídeo por equipo. Sin tarjeta.</p>
      </li>
      <li class="card">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/15 font-figures text-sm font-bold text-brand-500">2</span>
        <h3 class="mt-3 font-semibold text-slate-900">Contrata la licencia de club</h3>
        <p class="mt-1 text-sm text-slate-500">Mensual o anual, con un equipo incluido y cada uno más aparte. Si lo haces durante la prueba, no se cobra nada hasta que acaba.</p>
      </li>
      <li class="card">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/15 font-figures text-sm font-bold text-brand-500">3</span>
        <h3 class="mt-3 font-semibold text-slate-900">Añade técnicos y equipos</h3>
        <p class="mt-1 text-sm text-slate-500">Cuando los necesites. Se cobra al momento solo la parte que queda del periodo, y desde la renovación, entero.</p>
      </li>
      <li class="card">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/15 font-figures text-sm font-bold text-brand-500">4</span>
        <h3 class="mt-3 font-semibold text-slate-900">Cancela sin permanencia</h3>
        <p class="mt-1 text-sm text-slate-500">Mantienes el acceso hasta el final de lo pagado. Tus datos no se borran nunca.</p>
      </li>
    </ol>
  </section>
</template>
