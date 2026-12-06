<script setup lang="ts">
import type { DataSource } from '@/legal/entity';

// Una fuente de datos en su página: la web, quién la publica (y la licencia de sus datos si la tiene), qué se toma de
// ella y para qué, y sus límites. Se pinta dentro de LegalPage, que da la tipografía y apila la tabla en el móvil (cada
// fila, una tarjeta con su etiqueta).
defineProps<{ source: DataSource }>();
</script>

<template>
  <section :id="source.id" :aria-labelledby="`${source.id}-title`">
    <h2 :id="`${source.id}-title`">
      <a :href="source.url" target="_blank" rel="noopener" class="inline-flex items-baseline gap-2">
        {{ source.site }}<Icon icon="up-right-from-square" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span class="sr-only">&nbsp;(se abre en otra pestaña)</span>
      </a>
    </h2>
    <p class="mt-1 text-slate-500">{{ source.publisher }} · {{ source.territory }}</p>
    <p v-if="source.licence" class="mt-1 text-slate-500">
      Datos con licencia <a :href="source.licence.url" target="_blank" rel="noopener">{{ source.licence.name }}</a>
    </p>

    <table>
      <thead>
        <tr>
          <th scope="col" class="w-2/5">Qué se toma</th>
          <th scope="col">Para qué</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="use in source.uses" :key="use.data">
          <td data-label="Qué se toma"><strong>{{ use.data }}</strong></td>
          <td data-label="Para qué">{{ use.purpose }}</td>
        </tr>
      </tbody>
    </table>

    <template v-if="source.limits.length">
      <h3 class="mt-4">Con límite</h3>
      <ul>
        <li v-for="limit in source.limits" :key="limit">{{ limit }}</li>
      </ul>
    </template>
  </section>
</template>
