import { linearGradient } from '../gradient';
import { palette, ratingScale } from '../theme';

// Lo que comparten los gráficos de esta carpeta; el índice no lo reexporta.

// ------------------------------------------------------------------ utilidades

export const n1 = (value: number) => value.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const n2 = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 2 });

export const outcomeLetter = { Win: 'V', Draw: 'E', Loss: 'D', NotPlayed: '–' } as const;
export const outcomeColor = { Win: palette.emerald, Draw: palette.amber, Loss: palette.rose, NotPlayed: palette.slate } as const;

/** Etiqueta del eje X de un partido: jornada y rival ("J3\nVAL"). */
export const matchLabel = (matchday: number, opponentShort: string) => `J${matchday}\n${opponentShort}`;

export const dot = (color: string) =>
  `<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${color};margin-right:6px"></span>`;

export const verticalGradient = (color: string, from = 0.35, to = 0) =>
  linearGradient(0, 1, [
    { offset: 0, color: hexToRgba(color, from) },
    { offset: 1, color: hexToRgba(color, to) },
  ]);

export function hexToRgba(hex: string, alpha: number) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Máximo "bonito" para escalar un eje: siempre algo por encima del valor más alto. */
export function niceMax(value: number) {
  if (value <= 0) return 1;
  const padded = value * 1.15;
  const magnitude = 10 ** Math.floor(Math.log10(padded));
  return Math.ceil(padded / (magnitude / 2)) * (magnitude / 2);
}

export interface AxisTooltipParam {
  dataIndex: number;
  seriesName: string;
  value: unknown;
  color: string;
}

export const visualMapRating = (seriesIndex: number) => ({
  show: false,
  type: 'piecewise' as const,
  seriesIndex,
  dimension: 1,
  pieces: ratingScale.map((band) => ({ ...('gte' in band ? { gte: band.gte } : {}), ...('lt' in band ? { lt: band.lt } : {}), color: band.color })),
  outOfRange: { color: '#cbd5e1' },
});
