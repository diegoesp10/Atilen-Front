import { computed, reactive, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { formatClipClock, parseClipClock, type HighlightPlayerControls } from '@/components/highlights/highlights';

/** Lo que puede durar un tramo, en segundos (lo dice la API). */
export interface ClipBounds {
  minSeconds: number;
  maxSeconds: number;
}

/** Al marcar solo un extremo, el otro se pone a esta distancia. */
export const CLIP_DEFAULT_SECONDS = 10;
const FALLBACK_MAX_SECONDS = 60;

const round = (seconds: number) => Math.round(Math.max(0, seconds) * 10) / 10;

/**
 * El tramo de una jugada que se recorta del vídeo del partido: inicio y final a la décima, marcados mientras se ve
 * («Aquí») o escritos a mano, y por qué no vale si no vale. Lo comparten el editor de jugadas destacadas y las jugadas que
 * un equipo adjunta a su nota a un árbitro; ClipRangeFields lo enseña.
 * Los tiempos escritos se leen al salir del campo (o con Intro), para que no salten mientras se teclea; lo que no es un
 * tiempo se deshace. bounds en null: aún no se sabe cuánto puede durar, y no se da ningún aviso.
 */
export function useClipRange(options: {
  player: MaybeRefOrGetter<HighlightPlayerControls | null>;
  durationSeconds: MaybeRefOrGetter<number | null | undefined>;
  bounds: MaybeRefOrGetter<ClipBounds | null | undefined>;
}) {
  const start = ref<number | null>(null);
  const end = ref<number | null>(null);
  const startText = ref('');
  const endText = ref('');
  watch(start, (value) => { startText.value = value == null ? '' : formatClipClock(value); });
  watch(end, (value) => { endText.value = value == null ? '' : formatClipClock(value); });

  const player = () => toValue(options.player);
  const maxSeconds = () => toValue(options.bounds)?.maxSeconds ?? FALLBACK_MAX_SECONDS;
  const limit = computed(() => {
    const duration = toValue(options.durationSeconds);
    return duration ? duration + 1 : Number.POSITIVE_INFINITY;
  });

  function markStart() {
    const current = player();
    if (!current) return;
    const at = round(current.currentTime());
    start.value = at;
    if (end.value == null || end.value <= at || end.value - at > maxSeconds()) end.value = round(Math.min(at + CLIP_DEFAULT_SECONDS, limit.value));
  }

  function markEnd() {
    const current = player();
    if (!current) return;
    const at = round(current.currentTime());
    end.value = at;
    if (start.value == null || start.value >= at || at - start.value > maxSeconds()) start.value = round(Math.max(0, at - CLIP_DEFAULT_SECONDS));
  }

  function read(which: 'start' | 'end') {
    const [value, text] = which === 'start' ? [start, startText] : [end, endText];
    const parsed = parseClipClock(text.value);
    if (parsed === null) {
      text.value = value.value == null ? '' : formatClipClock(value.value);
      return;
    }
    value.value = parsed;
  }

  const length = computed(() => (start.value != null && end.value != null ? round(end.value - start.value) : null));
  const problem = computed(() => {
    const bounds = toValue(options.bounds);
    if (!bounds || start.value == null || end.value == null || length.value == null) return null;
    if (end.value <= start.value) return 'El final tiene que ir después del inicio.';
    if (length.value < bounds.minSeconds || length.value > bounds.maxSeconds) return `Una jugada dura entre ${bounds.minSeconds} y ${bounds.maxSeconds} segundos.`;
    if (end.value > limit.value) return 'El final se pasa del vídeo.';
    return null;
  });
  const ready = computed(() => start.value != null && end.value != null && !problem.value);
  const canMark = computed(() => !!player());

  function preview() {
    const current = player();
    if (current && start.value != null && end.value != null && end.value > start.value) current.playRange(start.value, end.value);
  }

  function set(from: number, to: number) {
    start.value = round(from);
    end.value = round(to);
  }

  function clear() {
    start.value = null;
    end.value = null;
  }

  return reactive({ start, end, startText, endText, length, problem, ready, canMark, markStart, markEnd, read, preview, set, clear });
}

export type ClipRange = ReturnType<typeof useClipRange>;
