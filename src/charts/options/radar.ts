import { chartPalettes, palette, seriesColors, type ChartTheme } from '../theme';
import { hexToRgba, matchLabel, n1, n2, niceMax } from './helpers';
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

/** Radar del perfil por 90' (jugador frente a la media de la plantilla, o varios jugadores en el comparador). */
export function profileRadarOption(entries: RadarEntry[], best: PlayerAxesDto, includeSaves: boolean, theme: ChartTheme = 'light'): EChartsOption {
  const colors = chartPalettes[theme];
  const axes = radarAxes.filter((a) => includeSaves || !a.goalkeeper);
  const value = (e: RadarEntry, key: keyof PlayerAxesDto) => (e.axes[key] as number | null) ?? 0;

  const indicator = axes.map((a) => {
    if (a.key === 'averageRating') return { name: a.label, min: 3, max: 10 };
    if (a.key === 'participationPct') return { name: a.label, max: 100 };
    const top = Math.max((best[a.key] as number) ?? 0, ...entries.map((e) => value(e, a.key)));
    return { name: `${a.label}`, max: niceMax(top) };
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
    legend: { bottom: 0 },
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
      radius: '66%',
      center: ['50%', '48%'],
      splitNumber: 4,
      shape: 'polygon',
      axisName: { color: colors.text, fontSize: 11 },
      splitArea: { areaStyle: { color: colors.radarArea } },
      splitLine: { lineStyle: { color: colors.gridLine } },
      axisLine: { lineStyle: { color: colors.gridLine } },
    },
    series: [{ type: 'radar', data, emphasis: { lineStyle: { width: 4 } } }],
  } as EChartsOption;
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
export function leagueRadarOption(axes: string[], entries: LeagueRadarEntry[], theme: ChartTheme = 'light'): EChartsOption {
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
  return {
    legend: { bottom: 0 },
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
      indicator: axes.map((name) => ({ name, min: 0, max: 100 })),
      radius: crowded ? '58%' : '64%',
      center: ['50%', crowded ? '43%' : '47%'],
      splitNumber: 4,
      shape: 'polygon',
      axisName: { color: colors.text, fontSize: 11 },
      splitArea: { areaStyle: { color: colors.radarArea } },
      splitLine: { lineStyle: { color: colors.gridLine } },
      axisLine: { lineStyle: { color: colors.gridLine } },
    },
    series: [{ type: 'radar', data, emphasis: { lineStyle: { width: 4 } } }],
  } as EChartsOption;
}

/** Barras agrupadas por métrica (por 90') para comparar jugadores. */
export function per90BarsOption(entries: RadarEntry[]): EChartsOption {
  const metrics = radarAxes.filter((a) => a.per90);
  return {
    grid: { left: 36, right: 16, top: 40, bottom: 56 },
    legend: { top: 0 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v) => `${n2(Number(v))} /90'` },
    xAxis: { type: 'category', data: metrics.map((m) => m.label), axisLabel: { interval: 0, rotate: 20 } },
    yAxis: { type: 'value', name: "por 90'" },
    series: entries.map((e, i) => ({
      name: e.name,
      type: 'bar' as const,
      barMaxWidth: 22,
      itemStyle: { color: e.reference ? palette.slate : seriesColors[i % seriesColors.length] },
      data: metrics.map((m) => e.axes[m.key] as number),
    })),
  } as EChartsOption;
}

/** Nota de varios jugadores partido a partido (comparador). */
export function ratingComparisonOption(series: Array<{ name: string; points: PlayerMatchPointDto[] }>): EChartsOption {
  const reference = series[0]?.points ?? [];
  const categories = reference.map((p) => matchLabel(p.match.matchday, p.opponentShortName));

  return {
    grid: { left: 36, right: 16, top: 40, bottom: 44 },
    legend: { top: 0 },
    tooltip: { trigger: 'axis', valueFormatter: (v) => (v === null || v === undefined || v === '-' ? 'no jugó' : n1(Number(v))) },
    xAxis: { type: 'category', data: categories, boundaryGap: true },
    yAxis: { type: 'value', min: 3, max: 10, interval: 1 },
    series: series.map((s, i) => ({
      name: s.name,
      type: 'line' as const,
      connectNulls: true,
      symbolSize: 9,
      itemStyle: { color: seriesColors[i % seriesColors.length] },
      lineStyle: { width: 3, color: seriesColors[i % seriesColors.length] },
      data: s.points.map((p) => p.performance?.rating ?? null),
    })),
  } as EChartsOption;
}
