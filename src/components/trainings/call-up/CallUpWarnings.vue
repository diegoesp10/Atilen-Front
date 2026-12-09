<script setup lang="ts">
import Alert from '@/components/ui/Alert.vue';
import type { CallUpEntryDto } from '@/types/api';

// Los avisos de encima de la lista para quien la prepara: convocados en lo enviado que no pueden ir (sancionados y
// lesionados el día del partido) y los apercibidos, que pueden ir pero van marcados. locked: la convocatoria enviada,
// con la lista fija.
defineProps<{
  canEdit: boolean;
  locked: boolean;
  calledSuspended: CallUpEntryDto[];
  calledInjured: CallUpEntryDto[];
  warned: CallUpEntryDto[];
}>();
</script>

<template>
  <Alert v-if="canEdit && calledSuspended.length" kind="warning" class="mb-3">
    {{ calledSuspended.map((e) => e.playerName).join(', ') }} {{ calledSuspended.length === 1 ? 'está sancionado' : 'están sancionados' }} para este partido y no
    {{ calledSuspended.length === 1 ? 'puede' : 'pueden' }} ir:
    <template v-if="locked">{{ calledSuspended.length === 1 ? 'va' : 'van' }} en la convocatoria enviada. Pulsa «Modificar la convocatoria» para {{ calledSuspended.length === 1 ? 'quitarlo' : 'quitarlos' }}.</template>
    <template v-else>ya {{ calledSuspended.length === 1 ? 'lo hemos quitado' : 'los hemos quitado' }} de la lista. Guarda o reenvía la convocatoria para que quede así.</template>
  </Alert>
  <Alert v-if="canEdit && calledInjured.length" kind="warning" class="mb-3">
    {{ calledInjured.map((e) => e.playerName).join(', ') }} {{ calledInjured.length === 1 ? 'está lesionado' : 'están lesionados' }} el día del partido y no
    {{ calledInjured.length === 1 ? 'puede' : 'pueden' }} ir:
    <template v-if="locked">{{ calledInjured.length === 1 ? 'va' : 'van' }} en la convocatoria enviada. Pulsa «Modificar la convocatoria» para {{ calledInjured.length === 1 ? 'quitarlo' : 'quitarlos' }}.</template>
    <template v-else>ya {{ calledInjured.length === 1 ? 'lo hemos quitado' : 'los hemos quitado' }} de la lista. Guarda o reenvía la convocatoria para que quede así.</template>
  </Alert>
  <Alert v-if="canEdit && warned.length" kind="warning" class="mb-3">
    <template v-if="warned.length === 1">{{ warned[0].playerName }} está apercibido: lleva {{ warned[0].cycleYellows }} amarillas y, si ve otra en este partido, se pierde el siguiente de liga.</template>
    <template v-else>Están apercibidos {{ warned.map((e) => e.playerName).join(', ') }}: llevan 4 amarillas y, si ven otra en este partido, se pierden el siguiente de liga.</template>
    Puedes convocarlos; van marcados en la lista.
  </Alert>
</template>
