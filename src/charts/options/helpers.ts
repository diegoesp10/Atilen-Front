import { linearGradient } from '../gradient';
import { AXIS_NAME_PX, COMPACT_LEGEND, LEGEND, isCompact, legendHeight, legendStyleOption, type ChartSize } from '../layout';
import { palette, ratingScale } from '../theme';

// Lo que comparten los gráficos de esta carpeta; el índice no lo reexporta.

// ------------------------------------------------------------------ utilidades

export const n1 = (value: number) => value.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const n2 = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 2 });

export const outcomeLetter = { Win: 'V', Draw: 'E', Loss: 'D', NotPlayed: '–' } as const;
export const outcomeColor = { Win: palette.emerald, Draw: palette.amber, Loss: palette.rose, NotPlayed: palette.slate } as const;

/** El rival en el globo de un partido: siempre con «vs» (nunca «@») y si se jugó en casa o fuera. */
export const versus = (home: boolean, opponentName: string) => `vs ${opponentName} (${home ? 'en casa' : 'fuera'})`;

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

// ------------------------------------------------------------------ colocación según el sitio

/** Lo que dejaban arriba los gráficos con leyenda en una línea: en ancho no se encoge por debajo. */
const MIN_TOP_PX = 40;

/**
 * Leyenda arriba y dónde empieza el dibujo (`top` de la rejilla) para que no la pise: con sus líneas medidas en el ancho
 * de la caja (en el móvil pasa de línea) y, si el eje vertical lleva nombre («goles», «por 90'»), su sitio debajo.
 */
export function topLegend(names: readonly string[], size: ChartSize, withAxisName = false) {
  const style = isCompact(size) ? COMPACT_LEGEND : LEGEND;
  const top = legendHeight(names, size.width, style) + (withAxisName ? AXIS_NAME_PX : 8);
  return { legend: { top: 0, ...legendStyleOption(style) }, top: Math.max(MIN_TOP_PX, top) };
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
