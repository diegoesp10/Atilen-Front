// Medidas de cada gráfico según el sitio que tiene: AppChart mide su caja y se la pasa a quien construye la opción, que
// decide con ella cómo se colocan leyenda, ejes y etiquetas. Así un gráfico no se aprieta en el móvil ni se pisa a sí
// mismo: en estrecho cambia de forma (nombres encima de las barras, leyenda en varias líneas con sitio reservado...).
import { CHART_FONT } from './theme';

/** Lo que mide la caja de un gráfico, en px. Sin medir (pruebas, primer cálculo), 0 de ancho: la forma ancha. */
export interface ChartSize {
  width: number;
  height: number;
}

export const UNMEASURED: ChartSize = { width: 0, height: 0 };

/** Algo de un gráfico (su opción o su alto) ya hecho o calculado con lo que mide su caja. */
export type ChartSource<T> = T | ((size: ChartSize) => T);

export const resolveChartSource = <T>(source: ChartSource<T>, size: ChartSize): T =>
  typeof source === 'function' ? (source as (size: ChartSize) => T)(size) : source;

/** Por debajo de este ancho de caja, la forma compacta (la del móvil). */
export const COMPACT_CHART_PX = 480;

export const isCompact = ({ width }: ChartSize) => width > 0 && width < COMPACT_CHART_PX;

// ------------------------------------------------------------------ texto

let context: CanvasRenderingContext2D | null | undefined;

// Sin lienzo (las pruebas unitarias corren sin él) se estima por encima: mejor reservar una línea de más que pisarse.
function canvasContext() {
  if (context === undefined) {
    context = typeof document !== 'undefined' && typeof CanvasRenderingContext2D !== 'undefined'
      ? document.createElement('canvas').getContext('2d')
      : null;
  }
  return context;
}

/** Ancho en px de un texto con la letra de los gráficos. */
export function textWidth(text: string, fontSize: number, fontWeight: number | string = 400): number {
  const ctx = canvasContext();
  if (!ctx) return text.length * fontSize * 0.62;
  ctx.font = `${fontWeight} ${fontSize}px ${CHART_FONT}`;
  return ctx.measureText(text).width;
}

/** Un nombre de eje en líneas de como mucho `maxWidth` px, partiendo solo entre palabras (nunca una palabra). */
export function wrapWords(text: string, maxWidth: number, fontSize: number): string {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, fontSize) <= maxWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.join('\n');
}

// ------------------------------------------------------------------ leyenda

export interface LegendStyle {
  fontSize: number;
  /** Separación entre elementos y entre líneas (la del tema, 14). */
  itemGap: number;
  /** Ancho del icono de cada elemento (el del tema, 12). */
  itemWidth: number;
}

/** La leyenda del tema (theme.ts) y la del móvil, con la letra y los huecos un poco más pequeños. */
export const LEGEND: LegendStyle = { fontSize: 12, itemGap: 14, itemWidth: 12 };
export const COMPACT_LEGEND: LegendStyle = { fontSize: 11, itemGap: 10, itemWidth: 10 };

// Lo que ECharts pone alrededor y entre el icono y el texto, y el alto de cada línea.
const LEGEND_PADDING = 5;
const LEGEND_TEXT_GAP = 5;
const legendLineHeight = (style: LegendStyle) => style.fontSize + 4;

/** Las opciones de ECharts para una leyenda con este estilo. */
export const legendStyleOption = (style: LegendStyle) => ({
  itemGap: style.itemGap,
  itemWidth: style.itemWidth,
  textStyle: { fontSize: style.fontSize },
});

/**
 * Cuántas líneas ocupa una leyenda horizontal con estos nombres en este ancho, colocándolos como ECharts: uno detrás de
 * otro y a la línea siguiente el que ya no cabe.
 */
export function legendRows(names: readonly string[], width: number, style: LegendStyle = LEGEND): number {
  if (names.length === 0) return 0;
  if (width <= 0) return 1;
  const available = width - LEGEND_PADDING * 2;
  let rows = 1;
  let x = 0;
  for (const name of names) {
    const item = style.itemWidth + LEGEND_TEXT_GAP + textWidth(name, style.fontSize);
    if (x > 0 && x + item > available) {
      rows += 1;
      x = 0;
    }
    x += item + style.itemGap;
  }
  return rows;
}

/** Alto en px que ocupa esa leyenda, con su margen. */
export function legendHeight(names: readonly string[], width: number, style: LegendStyle = LEGEND): number {
  const rows = legendRows(names, width, style);
  if (rows === 0) return 0;
  return LEGEND_PADDING * 2 + rows * legendLineHeight(style) + (rows - 1) * style.itemGap;
}

// ------------------------------------------------------------------ ejes

/** Lo que ocupa el nombre de un eje vertical («goles», «por 90'») por encima del dibujo, con su separación. */
export const AXIS_NAME_PX = 22;

// ------------------------------------------------------------------ radar

export interface RadarFit {
  /** Nombre de cada eje, partido en líneas entre palabras. */
  names: string[];
  radius: number;
  /** Centro en px: en medio del sitio que deja la leyenda de abajo. */
  center: [number, number];
}

/** Separación entre el final de cada eje del radar y su nombre. */
export const RADAR_NAME_GAP = 8;
const RADAR_MARGIN = 4;
const RADAR_MIN_RADIUS = 48;

/**
 * El radio más grande con el que caben los nombres de todos los ejes, colocados como ECharts (empezando arriba y a la
 * misma distancia, `axisNameGap`, al final de cada eje): los de los lados se apoyan hacia fuera y los de arriba y abajo,
 * centrados. Los nombres de varias palabras van en líneas de como mucho `maxLineWidth`.
 */
export function fitRadar(labels: readonly string[], size: ChartSize, bottomReserved: number, fontSize: number, maxLineWidth = 76): RadarFit {
  const names = labels.map((label) => wrapWords(label, maxLineWidth, fontSize));
  const lineHeight = radarLineHeight(fontSize);
  const halfWidth = size.width / 2 - RADAR_MARGIN;
  const plotHeight = Math.max(0, size.height - bottomReserved);
  const halfHeight = plotHeight / 2 - RADAR_MARGIN;
  let radius = Math.min(halfWidth, halfHeight);
  names.forEach((name, index) => {
    const lines = name.split('\n');
    const width = Math.max(...lines.map((line) => textWidth(line, fontSize)));
    const height = lines.length * lineHeight;
    const angle = Math.PI / 2 - (index * 2 * Math.PI) / names.length;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    if (cos < 1e-6) {
      radius = Math.min(radius, halfHeight - height - RADAR_NAME_GAP, halfWidth - width / 2);
      return;
    }
    radius = Math.min(radius, (halfWidth - width) / cos - RADAR_NAME_GAP);
    if (sin > 1e-6) radius = Math.min(radius, (halfHeight - height / 2) / sin - RADAR_NAME_GAP);
  });
  return { names, radius: Math.max(RADAR_MIN_RADIUS, Math.floor(radius)), center: [size.width / 2, plotHeight / 2] };
}

const radarLineHeight = (fontSize: number) => fontSize + 3;

/**
 * Alto justo del radar que `fitRadar` coloca en `size` (como mucho, `size.height`): cuando lo que limita es el ancho
 * (en el móvil), sin franjas vacías arriba y abajo. Lo que sobresale cada nombre se calcula como en `fitRadar`.
 */
export function fittedRadarHeight(labels: readonly string[], size: ChartSize, bottomReserved: number, fontSize: number, maxLineWidth = 76): number {
  const { names, radius } = fitRadar(labels, size, bottomReserved, fontSize, maxLineWidth);
  const reach = radius + RADAR_NAME_GAP;
  const half = Math.max(
    ...names.map((name, index) => {
      const height = name.split('\n').length * radarLineHeight(fontSize);
      const sin = Math.abs(Math.sin(Math.PI / 2 - (index * 2 * Math.PI) / names.length));
      return Math.abs(sin - 1) < 1e-6 ? reach + height : reach * sin + height / 2;
    }),
  );
  return Math.min(size.height, Math.ceil(2 * (half + RADAR_MARGIN) + bottomReserved));
}
