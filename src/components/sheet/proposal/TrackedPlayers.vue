<script setup lang="ts">
import { computed } from 'vue';
import VideoCrop from '@/components/sheet/VideoCrop.vue';
import type { MomentKind } from '@/components/sheet/videoMoments';
import Badge from '@/components/ui/Badge.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import type { SelectOption } from '@/components/ui/select';
import type { VideoAnalysisPartDto, VideoAnalysisPlayerDto } from '@/types/api';
import { actionBits, DOUBTFUL_SHIRT, hasActions, PAGE, playersOf, playerTitle, unidentifiedMinutes } from './videoProposal';

/**
 * Los jugadores del equipo elegido en un vídeo: identificados por el dorsal (ya con su ficha) o seguidos a tramos (se
 * asignan a mano). Cada uno con su recorte, cuánto se le vio, sus acciones (a un clic de verlas en el vídeo) y, para quien
 * gestiona, la ficha a la que va.
 */
const props = defineProps<{
  part: VideoAnalysisPartDto;
  /** El equipo elegido en este vídeo (0 o 1). */
  ourTeam: number | null | undefined;
  teamName: string;
  canManage: boolean;
  /** La ficha asignada a cada jugador seguido (por su número de tramo). */
  assigned: Record<number, string | null> | undefined;
  playerOptions: SelectOption[];
}>();
/** Cuántos se enseñan; «Mostrar más» lo sube. */
const shown = defineModel<number | undefined>('shown');
const emit = defineEmits<{ assign: [tracklet: number, value: string | number | null]; watch: [player: VideoAnalysisPlayerDto, kind: MomentKind] }>();

const players = computed(() => playersOf(props.part, props.ourTeam));
</script>

<template>
  <div class="mt-5">
    <template v-if="part.identified">
      <h3 class="text-sm font-semibold text-slate-900">Jugadores identificados ({{ players.length }})</h3>
      <p class="text-xs text-slate-500">
        Los de {{ teamName }}, cada uno por el dorsal que se le lee en la espalda, cruzado con tu lado del acta oficial (solo los
        que jugaron y en sus minutos), y ya con su ficha. Cambia la ficha solo si no es él.
        <template v-if="unidentifiedMinutes(part, ourTeam) > 0">Hay {{ unidentifiedMinutes(part, ourTeam) }} min de jugadores a la vista sin identificar: cuentan para el equipo, no para nadie en concreto.</template>
      </p>
    </template>
    <template v-else>
      <h3 class="text-sm font-semibold text-slate-900">Jugadores seguidos ({{ players.length }})</h3>
      <p class="text-xs text-slate-500">
        Cada vez que el analizador pierde de vista a un jugador y lo vuelve a encontrar le da otro número: asigna a la misma ficha todos los
        tramos de un jugador y sus acciones se suman.
      </p>
    </template>
    <p class="mt-1 text-xs text-slate-500">
      Pases, pérdidas y recuperaciones salen solo de lo que se ve claro (el balón con el jugador y el campo a la vista): son un mínimo, no todos.
      El portero no pasa ni pierde: lo suyo son paradas (se queda con un balón del rival en su área) y saques (pone el balón en juego desde ella).
    </p>
    <p v-if="players.length === 0" class="mt-2 text-sm text-slate-500">
      {{ part.identified ? 'No se ha podido leer el dorsal de ningún jugador de este equipo.' : 'El analizador no ha seguido a ningún jugador de este equipo durante medio minuto.' }}
    </p>
    <ul v-else class="mt-3 divide-y divide-slate-100 rounded-xl border border-line">
      <li v-for="player in players.slice(0, shown ?? PAGE)" :key="player.tracklet" class="flex flex-wrap items-center gap-3 px-3 py-2">
        <VideoCrop :url="player.cropUrl" :alt="part.identified ? `Dorsal ${player.shirtNumber} en el vídeo` : `Jugador seguido n.º ${player.tracklet}`" />
        <div class="min-w-0 flex-1 basis-56">
          <p v-if="part.identified" class="text-sm font-medium text-slate-800">
            Dorsal {{ player.shirtNumber }}<template v-if="player.sheetName"> · {{ player.sheetName }}</template>
            <Badge v-if="player.goalkeeper" tone="blue" class="ml-1">Portero</Badge>
            <Badge v-if="player.shirtConfidence !== null && player.shirtConfidence < DOUBTFUL_SHIRT" tone="amber" class="ml-1" title="Pocas lecturas claras de su número: míralo en el recorte">Dorsal dudoso</Badge>
          </p>
          <p v-else class="text-sm font-medium text-slate-800">
            Seguido n.º {{ player.tracklet }}
            <Badge v-if="player.goalkeeper" tone="blue" class="ml-1">Portero</Badge>
            <Badge v-if="player.shirtNumber" tone="slate" class="ml-1">¿Dorsal {{ player.shirtNumber }}?</Badge>
          </p>
          <p class="text-xs text-slate-500">
            Del {{ player.from }} al {{ player.to }} · {{ player.minutesVisible }} min a la vista<template v-if="player.sheetMinutes !== null"> · <span class="text-slate-700" title="Por descarte: sin cambio, el partido entero, aunque el vídeo no lo vea todo el rato">{{ player.sheetMinutes }} min jugados según el acta</span></template>
            · <span title="Solo lo que recorre mientras el vídeo lo tiene a la vista: no es la distancia de todo el partido">{{ player.distanceM.toLocaleString('es-ES') }} m mientras se le ve</span>
          </p>
          <p v-if="actionBits(player).length === 0" class="mt-0.5 text-xs text-slate-400">Sin acciones con balón que llevar al acta</p>
          <p v-else-if="!player.moments" class="mt-0.5 text-xs" :class="hasActions(player.proposal) ? 'text-slate-700' : 'text-slate-400'">
            {{ actionBits(player).map((bit) => bit.text).join(' · ') }}
          </p>
          <!-- Cada acción, a un clic de verla en el vídeo -->
          <ul v-else class="mt-1 flex flex-wrap gap-1.5" :aria-label="`Acciones de ${playerTitle(part, player)}`">
            <li v-for="bit in actionBits(player)" :key="bit.kind" class="min-w-0 max-w-full">
              <button
                v-if="bit.moments > 0"
                type="button"
                class="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-surface-2 px-2 py-0.5 text-left text-xs font-medium text-slate-700 transition pointer-coarse:min-h-tap pointer-coarse:px-3 hover:border-brand-400 hover:text-slate-900"
                :title="`Ver en el vídeo: ${bit.text}`"
                @click="emit('watch', player, bit.kind)"
              >
                <Icon icon="play" class="h-2.5 w-2.5 shrink-0 text-accent-400" /><span class="break-words">{{ bit.text }}</span>
              </button>
              <span v-else class="inline-flex px-1 py-0.5 text-xs text-slate-500" title="Esta acción no tiene momento en el vídeo">{{ bit.text }}</span>
            </li>
          </ul>
        </div>
        <div v-if="canManage" class="w-full sm:w-80">
          <SearchSelect
            :model-value="assigned?.[player.tracklet] ?? null"
            :options="playerOptions"
            placeholder="— Sin asignar —"
            clearable
            searchable
            size="sm"
            :aria-label="part.identified ? `Ficha del dorsal ${player.shirtNumber}` : `Ficha del jugador seguido n.º ${player.tracklet}`"
            @update:model-value="(value) => emit('assign', player.tracklet, value)"
          />
        </div>
      </li>
    </ul>
    <button
      v-if="players.length > (shown ?? PAGE)"
      type="button"
      class="btn-ghost btn-sm mt-2"
      @click="shown = (shown ?? PAGE) + PAGE * 2"
    >
      Mostrar más ({{ players.length - (shown ?? PAGE) }} sin enseñar)
    </button>
  </div>
</template>
