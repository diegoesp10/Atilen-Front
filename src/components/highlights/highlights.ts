import type { MomentKind } from '@/components/sheet/videoMoments';
import type { HighlightClipStatus, HighlightDto, HighlightKind, HighlightOrigin, HighlightQuotaDto } from '@/types/highlights';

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

/** Cómo va el cupo de jugadas de una cuenta, igual en el editor y en la biblioteca. */
export interface HighlightQuotaView {
  /** Las que cuentan para el tope que se enseña («3 de 10»). */
  used: number;
  /** El tope que se enseña; null cuando ahora no puede guardar ninguna (sin club ni licencia). */
  limit: number | null;
  /** Quién se las cubre: «te las cubre el CD Ejemplo», «con tu licencia»… */
  coverage: string;
  /** Por qué no puede guardar otra (null si puede) y si se arregla con su licencia. */
  blocked: { message: string; license: boolean } | null;
}

/**
 * El cupo, para enseñarlo: al cuerpo técnico se las cubre todas el club, hasta el máximo por cuenta; al jugador, su club
 * le cubre unas pocas a la vez y con su licencia llega al máximo. coach: la cuenta es de técnico (la API no lo repite).
 */
export function highlightQuotaView(quota: HighlightQuotaDto, coach: boolean): HighlightQuotaView {
  const club = quota.clubName ? `el ${quota.clubName}` : 'el club';
  const full = quota.saved >= quota.max
    ? { message: `Tienes las ${quota.max} jugadas que caben en tu biblioteca: quita alguna para guardar otra.`, license: false }
    : null;

  if (coach) return { used: quota.saved, limit: quota.max, coverage: `te las cubre ${club}`, blocked: full };

  if (quota.clubIncluded !== null && !quota.ownLicense) {
    const earlier = quota.saved - quota.clubUsed;
    return {
      used: quota.clubUsed,
      limit: quota.clubIncluded,
      coverage: `te las cubre ${club}${earlier > 0 ? ` · ${earlier} más de antes` : ''}`,
      blocked: quota.canSave ? null : full ?? {
        message: `Ya tienes las ${quota.clubIncluded} jugadas que te cubre ${club}: quita alguna o activa tu licencia para guardar hasta ${quota.max}.`,
        license: true,
      },
    };
  }

  if (quota.ownLicense) {
    const coverage = quota.clubIncluded !== null
      ? `${quota.clubUsed} de ${quota.clubIncluded} te las cubre ${club}; el resto, tu licencia`
      : 'con tu licencia';
    return { used: quota.saved, limit: quota.max, coverage, blocked: full };
  }

  return {
    used: quota.saved,
    limit: null,
    coverage: 'ningún club te las cubre ahora',
    blocked: {
      message: `Las que tienes siguen aquí, pero ningún club te cubre jugadas ahora: activa tu licencia para guardar hasta ${quota.max}.`,
      license: true,
    },
  };
}
