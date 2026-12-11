<script setup lang="ts">
import { computed } from 'vue';
import { sheetOpenLabel } from '@/components/sheet/sheetOpen';
import Alert from '@/components/ui/Alert.vue';
import InfoTip from '@/components/ui/InfoTip.vue';
import type { OfficialUnmatchedPlayerDto } from '@/types/api';
import type { OfficialFill } from './useOfficialFill';

/**
 * Los avisos del acta interna que tienen que ver con el acta oficial, para quien la escribe: que todavía no ha llegado (se
 * rellena igual y se comparará al llegar), lo que acaba de poner la precarga o «Completar con el acta oficial», que el
 * árbitro aún no la ha cerrado y quién no cuadra con ella. Que no ha llegado lo ve también quien solo la lee.
 */
const props = defineProps<{
  canEdit: boolean;
  /** El partido ha empezado y el acta oficial cerrada aún no ha llegado. */
  awaiting: boolean;
  officialFill: OfficialFill | null;
  /** El acta oficial está publicada, pero el árbitro aún no la ha cerrado. */
  provisional: boolean;
  /** Jugaron según el acta oficial y no tienen ficha en la plantilla. */
  officialUnmatched: OfficialUnmatchedPlayerDto[];
  /** Marcados como que jugaron sin salir en el acta oficial cerrada. */
  playedNotInOfficial: string[];
  squadId: string;
}>();

const lineCount = (n: number, one: string, many: string) => (n === 1 ? `1 línea ${one}` : `${n} líneas ${many}`);
const officialFillText = computed(() => {
  const fill = props.officialFill;
  if (!fill) return '';
  const parts = [
    fill.added > 0 ? lineCount(fill.added, 'nueva', 'nuevas') : '',
    fill.updated > 0 ? lineCount(fill.updated, 'cambiada', 'cambiadas') : '',
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' y ') : 'la tabla ya coincidía';
});

const unmatchedText = computed(() =>
  props.officialUnmatched
    .map((p) => `${p.fullName} (${p.shirtNumber !== null ? `dorsal ${p.shirtNumber}, ` : ''}${p.minutesPlayed}')`)
    .join(', '));
</script>

<template>
  <Alert v-if="awaiting && !provisional" kind="info" class="mb-3">
    <span class="inline-flex flex-wrap items-center gap-x-1">
      <span>
        <Icon icon="hourglass-half" class="mr-1.5" />
        <template v-if="canEdit"><strong>Estás rellenando el acta interna:</strong> el acta oficial de la federación todavía no ha llegado.</template>
        <template v-else>El acta oficial de la federación todavía no ha llegado.</template>
        Cuando llegue, se compara con esta en el
        <RouterLink :to="{ query: { tab: 'comparador' } }" class="tap-target font-medium underline hover:no-underline">Comparador</RouterLink>.
      </span>
      <InfoTip label="Qué pasa cuando llegue el acta oficial">
        La app la descarga sola de la federación en cuanto se publica, sin que haga falta hacer nada. Entonces avisa por igual al
        club y al cuerpo técnico de los dos equipos, y el «Comparador» enseña, jugador a jugador, si la titularidad, los
        minutos, los goles y las tarjetas del acta interna coinciden con los suyos. La nota de cada jugador sale cuando hay
        resultado.
      </InfoTip>
    </span>
  </Alert>
  <Alert v-if="canEdit && officialFill" kind="info" class="mb-3">
    <Icon icon="file-import" class="mr-1.5" />
    <strong>{{ officialFill.auto ? 'Precargada con el acta oficial' : 'Completada con el acta oficial' }}:</strong>
    {{ officialFillText }}. La titularidad, los minutos, los goles y las tarjetas vienen de la federación y quedan resaltados;
    añade el resto de datos de cada uno y guarda el acta.
    <template v-if="officialFill.skipped.length > 0"> Sin marcar, porque constan sancionados: {{ officialFill.skipped.join(', ') }}.</template>
  </Alert>
  <Alert v-if="canEdit && provisional" kind="warning" class="mb-3">
    <Icon icon="hourglass-half" class="mr-1.5" />
    <strong>{{ sheetOpenLabel }}:</strong> la federación ya ha publicado las alineaciones, pero sin los goles, los cambios ni las tarjetas,
    así que todavía no se puede precargar el acta con ella. La app vuelve a mirarla sola: cuando el árbitro la cierre, al abrir esta página la tabla se
    precargará con ella (si ya hay líneas guardadas, con «Completar con el acta oficial»).
  </Alert>
  <Alert v-if="officialUnmatched.length > 0 || playedNotInOfficial.length > 0" kind="warning" class="mb-3">
    <p v-if="officialUnmatched.length > 0">
      Jugaron según el acta oficial y no tienen ficha en la plantilla: {{ unmatchedText }}.
      <RouterLink :to="{ name: 'squad', params: { squadId } }" class="font-medium underline">Dales ficha en Jugadores</RouterLink>
      para que tengan su línea.
    </p>
    <p v-if="playedNotInOfficial.length > 0" :class="officialUnmatched.length > 0 ? 'mt-1' : ''">
      Marcados como que jugaron y sin minutos en el acta oficial: {{ playedNotInOfficial.join(', ') }}. Revisa si jugaron
      o si su ficha se llama de otra forma.
    </p>
  </Alert>
</template>
