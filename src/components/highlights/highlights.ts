import type { MomentKind } from '@/components/sheet/videoMoments';
import type { HighlightClipStatus, HighlightDto, HighlightKind, HighlightOrigin } from '@/types/highlights';

// Lo que comparten el editor de jugadas, la biblioteca y sus ventanas: nombres, iconos y cómo se escriben los tiempos.

/** Lo que el editor de jugadas necesita del reproductor del vídeo del partido. */
export interface HighlightPlayerControls {
  currentTime(): number;
  seek(seconds: number): void;
  playRange(start: number, end: number): void;
}

/** Con qué se abre el editor: la acción del Ojeador que se quiere guardar (su tramo, su tipo y su nombre). */
export interface HighlightDraft {
  start: number;
  end: number;
  title?: string;
  kind?: HighlightKind;
}

export const highlightKindOrder: HighlightKind[] = ['Goal', 'Shot', 'Save', 'Recovery', 'Pass', 'Dribble', 'Defense', 'Other'];

export const highlightKindLabels: Record<HighlightKind, string> = {
  Goal: 'Gol',
  Shot: 'Tiro',
  Save: 'Parada',
  Recovery: 'Recuperación',
  Pass: 'Pase',
  Dribble: 'Regate',
  Defense: 'Defensa',
  Other: 'Otra',
};

export const highlightKindIcons: Record<HighlightKind, string> = {
  Goal: 'futbol',
  Shot: 'crosshairs',
  Save: 'hand',
  Recovery: 'rotate-right',
  Pass: 'paper-plane',
  Dribble: 'wind',
  Defense: 'shield-halved',
  Other: 'star',
};

export const highlightKindOptions = highlightKindOrder.map((value) => ({ value, label: highlightKindLabels[value] }));

export const highlightOriginLabels: Record<HighlightOrigin, string> = {
  Manual: 'Cortada a mano',
  Ojeador: 'Del Ojeador',
  Sent: 'Te la mandaron',
};

export const highlightStatusLabels: Record<HighlightClipStatus, string> = {
  Pending: 'En cola para prepararse',
  Rendering: 'Preparándose',
  Ready: 'Lista',
  Failed: 'No se pudo preparar',
};

/** Mientras se recorta, la biblioteca pregunta cada poco hasta que esté lista. */
export const isPreparing = (highlight: Pick<HighlightDto, 'status'>) => highlight.status === 'Pending' || highlight.status === 'Rendering';

/** La acción del Ojeador que se guarda como jugada: el tipo que más se le parece. */
export function highlightKindOf(kinds: readonly MomentKind[]): HighlightKind {
  if (kinds.includes('goals')) return 'Goal';
  if (kinds.includes('saves')) return 'Save';
  if (kinds.includes('shots') || kinds.includes('shotsOnTarget')) return 'Shot';
  if (kinds.includes('recoveries')) return 'Recovery';
  if (kinds.includes('passes')) return 'Pass';
  return 'Other';
}

/** «12:34,5» (o «1:02:03,4»): el segundo del vídeo a la décima, como lo guarda la jugada. */
export function formatClipClock(seconds: number): string {
  const tenths = Math.round(Math.max(0, seconds) * 10);
  const whole = Math.floor(tenths / 10);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = whole % 60;
  const clock = hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  return `${clock},${tenths % 10}`;
}

/** Lo contrario de formatClipClock: acepta «12:34,5», «12:34.5», «754,5» o «1:02:03»; null si no es un tiempo. */
export function parseClipClock(text: string): number | null {
  const value = text.trim().replace(',', '.');
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(value)) return null;
  const parts = value.split(':');
  const seconds = Number(parts.pop());
  const minutes = Number(parts.pop() ?? 0);
  const hours = Number(parts.pop() ?? 0);
  if (parts.length > 0 || (value.includes(':') && seconds >= 60) || (minutes >= 60 && hours > 0)) return null;
  return Math.round((hours * 3600 + minutes * 60 + seconds) * 10) / 10;
}

/** «14,7 s». */
export const formatClipLength = (seconds: number) => `${(Math.round(seconds * 10) / 10).toLocaleString('es-ES')} s`;
