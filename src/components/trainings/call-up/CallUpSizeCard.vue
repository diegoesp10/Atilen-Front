<script setup lang="ts">
// A cuántos se convoca y cuántos lleva marcados mientras se prepara: si sobran, si faltan o si está completa. El número
// fijo de la plantilla se cambia en su gestión; el de cada convocatoria, aquí.
defineProps<{
  squadId: string;
  sizeFixed: boolean;
  calledCount: number;
  size: number | null;
  over: number;
  missing: number;
  /** Hay una acción en marcha: no se cambia el número hasta que termine. */
  busy: boolean;
}>();
const emit = defineEmits<{ ask: [] }>();
</script>

<template>
  <section class="card" aria-labelledby="cu-size">
    <h3 id="cu-size" class="mb-1 font-semibold text-slate-900">Convocados</h3>
    <p class="font-display text-3xl font-semibold tabular-nums text-slate-900">
      {{ calledCount }}<span class="text-slate-400">/{{ size ?? '—' }}</span>
    </p>
    <p v-if="size === null" class="mt-1 text-sm text-warning">Di a cuántos convocas para este partido.</p>
    <p v-else-if="over > 0" class="mt-1 text-sm font-medium text-danger">Sobran {{ over }}: quita a {{ over === 1 ? 'uno' : over }} para poder guardarla.</p>
    <p v-else-if="missing > 0" class="mt-1 text-sm text-warning">Faltan {{ missing }} por convocar.</p>
    <p v-else class="mt-1 text-sm text-success"><Icon icon="check" class="mr-1 h-3 w-3" />Convocatoria completa.</p>
    <p class="mt-2 text-xs text-slate-500">
      <template v-if="sizeFixed">
        Es el número fijo de la plantilla; se cambia en
        <RouterLink :to="{ name: 'squad', params: { squadId } }" class="font-medium text-accent-400 hover:underline">Gestión de la plantilla</RouterLink>.
      </template>
      <template v-else>Lo decides en cada convocatoria.</template>
      Si la envías con menos, el cuerpo técnico y el club reciben un aviso de que faltan jugadores hasta que la completes.
    </p>
    <button v-if="!sizeFixed" type="button" class="btn-secondary btn-sm mt-3 w-full py-1.5" :disabled="busy" :title="busy ? 'Espera a que termine lo que se está guardando' : undefined" @click="emit('ask')">
      {{ size === null ? 'Decir a cuántos convoco' : 'Cambiar el número' }}
    </button>
  </section>
</template>
