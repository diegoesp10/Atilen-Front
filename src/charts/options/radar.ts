import {
  COMPACT_LEGEND,
  RADAR_NAME_GAP,
  fitRadar,
  fittedRadarHeight,
  isCompact,
  legendHeight,
  legendStyleOption,
  UNMEASURED,
  type ChartSize,
} from '../layout';
import { chartPalettes, palette, seriesColors, type ChartTheme } from '../theme';
import { hexToRgba, matchLabel, n1, n2, niceMax, topLegend } from './helpers';
import type { EChartsOption } from 'echarts';
import type { PlayerAxesDto, PlayerMatchPointDto } from '@/types/api';

// ------------------------------------------------------------------ radar (jugador y comparador)

export interface RadarEntry {
  name: string;
  axes: PlayerAxesDto;
  /** Media de la plantilla: línea discontinua y sin relleno. */
  reference?: boolean;
}

const radarAxes: Array<{ key: keyof PlayerAxesDto; label: string; per90?: boolean; goalkeeper?: boolean }> = [
  { key: 'goalsPer90', label: 'Goles', per90: true },
  { key: 'assistsPer90', label: 'Asistencias de gol', per90: true },
  { key: 'shotsOnTargetPer90', label: 'Tiros a puerta', per90: true },
  { key: 'tacklesPer90', label: 'Entradas', per90: true },
  { key: 'interceptionsPer90', label: 'Intercepciones', per90: true },
  { key: 'savesPer90', label: 'Paradas', per90: true, goalkeeper: true },
  { key: 'averageRating', label: 'Nota media' },
  { key: 'participationPct', label: 'Participación' },
];

const COMPACT_RADAR_FONT_PX = 10;

interface RadarFrame {
  names: string[];
  radius: number | string;
  center: [number | string, number | string];
  legend: ReturnType<typeof legendStyleOption> | Record<string, never>;
  nameGap?: number;
  fontSize: number;
}

/**
 * Colocación del radar en el móvil: letra más pequeña, nombres de los ejes en dos líneas si hace falta y el radio con el
 * que caben todos y la leyenda de abajo (que puede ocupar varias líneas). En ancho, el radio en porcentaje de siempre.
 */
function radarFrame(labels: string[], legendNames: string[], size: ChartSize, wide: Pick<RadarFrame, 'radius' | 'center'>): RadarFrame {
  if (!isCompact(size) || size.height <= 0) return { names: labels, ...wide, legend: {}, fontSize: 11 };
  const fit = fitRadar(labels, size, legendHeight(legendNames, size.width, COMPACT_LEGEND), COMPACT_RADAR_FONT_PX);
  return { ...fit, legend: legendStyleOption(COMPACT_LEGEND), nameGap: RADAR_NAME_GAP, fontSize: COMPACT_RADAR_FONT_PX };
}

/** Alto de un radar: en el móvil, el justo para el radar y sus nombres (lo limita el ancho); si no, `wide`. */
function radarHeight(labels: string[], legendNames: string[], size: ChartSize, wide: number): number {
  if (!isCompact(size)) return wide;
  return fittedRadarHeight(labels, { width: size.width, height: wide }, legendHeight(legendNames, size.width, COMPACT_LEGEND), COMPACT_RADAR_FONT_PX);
}

const profileAxes = (includeSaves: boolean) => radarAxes.filter((a) => includeSaves || !a.goalkeeper);

/** Alto del radar del perfil por 90' (`wide`, el de siempre con sitio). */
export const profileRadarHeight = (entries: RadarEntry[], includeSaves: boolean, size: ChartSize, wide: number) =>
  radarHeight(profileAxes(includeSaves).map((a) => a.label), entries.map((e) => e.name), size, wide);

/** Alto del radar frente a la liga (`wide`, el de siempre con sitio). */
export const leagueRadarHeight = (axes: string[], entries: LeagueRadarEntry[], size: ChartSize, wide: number) =>
  radarHeight(axes, entries.map((e) => e.name), size, wide);

/** Radar del perfil por 90' (jugador frente a la media de la plantilla, o varios jugadores en el comparador). */
export function profileRadarOption(
  entries: RadarEntry[], best: PlayerAxesDto, includeSaves: boolean, theme: ChartTheme = 'light', size: ChartSize = UNMEASURED,
): EChartsOption {
  const colors = chartPalettes[theme];
  const axes = profileAxes(includeSaves);
  const value = (e: RadarEntry, key: keyof PlayerAxesDto) => (e.axes[key]) ?? 0;
  const frame = radarFrame(axes.map((a) => a.label), entries.map((e) => e.name), size, { radius: '66%', center: ['50%', '48%'] });

  const indicator = axes.map((a, i) => {
    const name = frame.names[i];
    if (a.key === 'averageRating') return { name, min: 3, max: 10 };
    if (a.key === 'participationPct') return { name, max: 100 };
    const top = Math.max((best[a.key]) ?? 0, ...entries.map((e) => value(e, a.key)));
    return { name, max: niceMax(top) };
  });

  let colorIndex = 0;
  const data = entries.map((e) => {
    const color = e.reference ? palette.slate : seriesColors[colorIndex++ % seriesColors.length];
    return {
      name: e.name,
      value: axes.map((a) => (a.key === 'averageRating' ? (e.axes.averageRating ?? 3) : value(e, a.key))),
      symbol: e.reference ? 'none' : 'circle',
      lineStyle: { color, width: e.reference ? 1.5 : 2.5, type: e.reference ? ('dashed' as const) : ('solid' as const) },
      itemStyle: { color },
      areaStyle: e.reference ? undefined : { color: hexToRgba(color, entries.filter((x) => !x.reference).length > 1 ? 0.12 : 0.28) },
    };
  });

  return {
    legend: { bottom: 0, ...frame.legend },
    tooltip: {
      trigger: 'item',
      formatter: (raw: unknown) => {
        const p = raw as { name: string; value: number[]; color: string };
        const rows = axes.map((a, i) => {
          const v = p.value[i];
          const text = a.key === 'averageRating' ? n1(v) : a.key === 'participationPct' ? `${Math.round(v)} %` : `${n2(v)} /90'`;
          return `${a.label}: <b>${text}</b>`;
        });
        return `<b>${p.name}</b><br/>${rows.join('<br/>')}`;
      },
    },
    radar: {
      indicator,
      radius: frame.radius,
      center: frame.center,
      splitNumber: 4,
      shape: 'polygon',
      axisNameGap: frame.nameGap,
      axisName: { color: colors.text, fontSize: frame.fontSize, lineHeight: frame.fontSize + 3 },
      splitArea: { areaStyle: { color: colors.radarArea } },
      splitLine: { lineStyle: { color: colors.gridLine } },
      axisLine: { lineStyle: { color: colors.gridLine } },
    },
    series: [{ type: 'radar', data, emphasis: { lineStyle: { width: 4 } } }],
  };
}

export interface LeagueRadarEntry {
  name: string;
  /** Percentil (0–100) en cada eje, en el orden de los ejes; null: sin dato. */
  percentiles: (number | null)[];
  /** El valor de cada eje ya escrito, para la ayuda. */
  values: string[];
  /** La media del puesto: línea discontinua, sin relleno. */
  reference?: boolean;
}

/**
 * Radar de la comparativa en la liga: cada eje es el percentil entre los del puesto (0–100), así cifras de escalas muy
 * distintas (paradas, acierto en el pase, nota) se leen igual: más fuera, mejor que más jugadores.
 */
export function leagueRadarOption(axes: string[], entries: LeagueRadarEntry[], theme: ChartTheme = 'light', size: ChartSize = UNMEASURED): EChartsOption {
  const colors = chartPalettes[theme];
  let colorIndex = 0;
  const solid = entries.filter((e) => !e.reference).length;
  const data = entries.map((e) => {
    const color = e.reference ? palette.slate : seriesColors[colorIndex++ % seriesColors.length];
    return {
      name: e.name,
      value: e.percentiles.map((p) => p ?? 0),
      symbol: e.reference ? 'none' : 'circle',
      lineStyle: { color, width: e.reference ? 1.5 : 2.5, type: e.reference ? ('dashed' as const) : ('solid' as const) },
      itemStyle: { color },
      areaStyle: e.reference ? undefined : { color: hexToRgba(color, solid > 1 ? 0.12 : 0.28) },
    };
  });

  // La leyenda pasa de línea en vez de desplazarse (no esconde a nadie ni la línea de la mitad); con varios jugadores
  // puede ocupar dos, así que el radar sube un poco.
  const crowded = entries.length > 3;
  const frame = radarFrame(axes, entries.map((e) => e.name), size, { radius: crowded ? '58%' : '64%', center: ['50%', crowded ? '43%' : '47%'] });
  return {
    legend: { bottom: 0, ...frame.legend },
    tooltip: {
      trigger: 'item',
      formatter: (raw: unknown) => {
        const p = raw as { name: string; dataIndex: number };
        const entry = entries[p.dataIndex];
        if (!entry) return '';
        const rows = axes.map((label, i) => {
          const percentile = entry.percentiles[i];
          return `${label}: <b>${entry.values[i] ?? '—'}</b>${entry.reference || percentile === null ? '' : ` · P${Math.round(percentile)}`}`;
        });
        return `<b>${entry.name}</b><br/>${rows.join('<br/>')}`;
      },
    },
    radar: {
      indicator: frame.names.map((name) => ({ name, min: 0, max: 100 })),
      radius: frame.radius,
      center: frame.center,
      splitNumber: 4,
      shape: 'polygon',
      axisNameGap: frame.nameGap,
      axisName: { color: colors.text, fontSize: frame.fontSize, lineHeight: frame.fontSize + 3 },
      splitArea: { areaStyle: { color: colors.radarArea } },
      splitLine: { lineStyle: { color: colors.gridLine } },
      axisLine: { lineStyle: { color: colors.gridLine } },
    },
    series: [{ type: 'radar', data, emphasis: { lineStyle: { width: 4 } } }],
  };
}

// En el móvil, las acciones van en filas (su nombre encima y una barra por jugador debajo): en columnas, los nombres
// inclinados se cortaban por la izquierda y las barras quedaban como hilos.
const PER90_BAR_PX = 8;
const PER90_BAR_GAP_PX = 3;
const PER90_ROW_EXTRA_PX = 26;
const PER90_AXIS_PX = 28;

const per90Metrics = () => radarAxes.filter((a) => a.per90);

/** Alto del gráfico de acciones por 90': fijo en ancho y, en el móvil, lo que pidan las filas y la leyenda. */
export function per90BarsHeight(entries: RadarEntry[], size: ChartSize = UNMEASURED): number {
  if (!isCompact(size)) return 300;
  const row = entries.length * (PER90_BAR_PX + PER90_BAR_GAP_PX) + PER90_ROW_EXTRA_PX;
  return topLegend(entries.map((e) => e.name), size).top + per90Metrics().length * row + PER90_AXIS_PX;
}

/** Barras agrupadas por métrica (por 90') para comparar jugadores. */
export function per90BarsOption(entries: RadarEntry[], size: ChartSize = UNMEASURED): EChartsOption {
  const metrics = per90Metrics();
  const compact = isCompact(size);
  const { legend, top } = topLegend(entries.map((e) => e.name), size, !compact);
  const series = entries.map((e, i) => ({
    name: e.name,
    type: 'bar' as const,
    barMaxWidth: compact ? PER90_BAR_PX : 22,
    barGap: compact ? `${Math.round((PER90_BAR_GAP_PX / PER90_BAR_PX) * 100)}%` : undefined,
    itemStyle: { color: e.reference ? palette.slate : seriesColors[i % seriesColors.length], borderRadius: compact ? [0, 4, 4, 0] : [4, 4, 0, 0] },
    data: metrics.map((m) => e.axes[m.key] as number),
  }));
  const tooltip = { trigger: 'axis' as const, axisPointer: { type: 'shadow' as const }, valueFormatter: (v: unknown) => `${n2(Number(v))} /90'` };

  if (compact) {
    const group = entries.length * (PER90_BAR_PX + PER90_BAR_GAP_PX);
    return {
      grid: { left: 4, right: 12, top, bottom: PER90_AXIS_PX - 4 },
      legend,
      tooltip,
      xAxis: { type: 'value', splitNumber: 3 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: metrics.map((m) => m.label),
        axisLabel: { inside: true, align: 'left', verticalAlign: 'bottom', padding: [0, 0, group / 2 + 3, 0], fontSize: 11 },
      },
      series,
    };
  }

  return {
    grid: { left: 36, right: 16, top, bottom: 56 },
    legend,
    tooltip,
    xAxis: { type: 'category', data: metrics.map((m) => m.label), axisLabel: { interval: 0, rotate: 20 } },
    yAxis: { type: 'value', name: "por 90'", nameTextStyle: { align: 'left' } },
    series,
  };
}

/** Nota de varios jugadores partido a partido (comparador). */
export function ratingComparisonOption(series: Array<{ name: string; points: PlayerMatchPointDto[] }>, size: ChartSize = UNMEASURED): EChartsOption {
  const reference = series[0]?.points ?? [];
  const categories = reference.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const { legend, top } = topLegend(series.map((s) => s.name), size);

  return {
    grid: isCompact(size) ? { left: 28, right: 8, top, bottom: 40 } : { left: 36, right: 16, top, bottom: 44 },
    legend,
    tooltip: { trigger: 'axis', valueFormatter: (v) => (v === null || v === undefined || v === '-' ? 'no jugó' : n1(Number(v))) },
    xAxis: { type: 'category', data: categories, boundaryGap: true },
    yAxis: { type: 'value', min: 3, max: 10, interval: 1 },
    series: series.map((s, i) => ({
      name: s.name,
      type: 'line' as const,
      connectNulls: true,
      symbolSize: isCompact(size) ? 7 : 9,
      itemStyle: { color: seriesColors[i % seriesColors.length] },
      lineStyle: { width: isCompact(size) ? 2.5 : 3, color: seriesColors[i % seriesColors.length] },
      data: s.points.map((p) => p.performance?.rating ?? null),
    })),
  };
}
