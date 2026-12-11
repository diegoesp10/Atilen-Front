import { isCompact, UNMEASURED, type ChartSize } from '../layout';
import { chartPalettes, palette, ratingColor, type ChartTheme } from '../theme';
import {
  dot,
  matchLabel,
  n1,
  n2,
  outcomeColor,
  outcomeLetter,
  topLegend,
  verticalGradient,
  versus,
  visualMapRating,
  type AxisTooltipParam,
} from './helpers';
import type { EChartsOption } from 'echarts';
import type { PlayerMatchPointDto } from '@/types/api';

// ------------------------------------------------------------------ jugador

/** Evolución de la nota partido a partido, coloreada por tramos, con su media y la de la plantilla. */
export function ratingTrendOption(
  points: PlayerMatchPointDto[], squadAverage?: number | null, theme: ChartTheme = 'light', size: ChartSize = UNMEASURED,
): EChartsOption {
  const colors = chartPalettes[theme];
  // En el móvil, los nombres de las líneas de referencia van encima de ellas, dentro del dibujo, en vez de ocupar a la
  // derecha casi un tercio del ancho.
  const compact = isCompact(size);
  const categories = points.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const ratings = points.map((p) => p.performance?.rating ?? null);
  const rated = ratings.filter((r): r is number => r !== null);
  const average = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : null;

  const markData: Array<Record<string, unknown>> = [];
  if (average !== null) markData.push({ yAxis: average, name: 'Su media', lineStyle: { color: palette.emerald }, label: { formatter: `Media ${n1(average)}`, color: colors.text } });
  if (squadAverage) markData.push({ yAxis: squadAverage, name: 'Media plantilla', lineStyle: { color: palette.slate }, label: { formatter: `Plantilla ${n1(squadAverage)}`, color: colors.textMuted } });

  return {
    grid: compact ? { left: 28, right: 8, top: 16, bottom: 40 } : { left: 36, right: 90, top: 24, bottom: 44 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#94a3b8', type: 'dashed' } },
      formatter: (raw: unknown) => {
        const [param] = raw as AxisTooltipParam[];
        const point = points[param.dataIndex];
        const perf = point.performance;
        const head = `<b>J${point.match.matchday}</b> · ${versus(point.home, point.opponentName)}<br/>` +
          `${point.goalsFor ?? '–'}-${point.goalsAgainst ?? '–'} ${dot(outcomeColor[point.outcome])}${outcomeLetter[point.outcome]}`;
        if (!perf || perf.rating === null) return `${head}<br/><span style="color:${colors.textMuted}">No jugó</span>`;
        return `${head}<br/>${dot(ratingColor(perf.rating))}Nota <b>${n1(perf.rating)}</b><br/>` +
          `${perf.minutesPlayed}' · ${perf.goals} G · ${perf.assists} A · ${perf.shotsOnTarget}/${perf.shots} tiros`;
      },
    },
    visualMap: visualMapRating(0),
    xAxis: { type: 'category', data: categories, boundaryGap: true },
    yAxis: { type: 'value', min: 3, max: 10, interval: 1 },
    series: [
      {
        name: 'Nota',
        type: 'line',
        data: ratings,
        connectNulls: true,
        symbolSize: compact ? 8 : 11,
        lineStyle: { width: compact ? 2.5 : 3 },
        areaStyle: { color: verticalGradient(palette.emerald, 0.28) },
        emphasis: { focus: 'series', scale: 1.4 },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { type: 'dashed', width: 1.5 },
          label: compact ? { position: 'insideEndTop', fontSize: 10 } : { position: 'end', fontSize: 11 },
          data: markData,
        },
      },
    ],
  };
}

const breakdownBlocks = [
  { key: 'attack', label: 'Ataque', color: palette.emerald },
  { key: 'creation', label: 'Creación', color: palette.sky },
  { key: 'defense', label: 'Defensa', color: palette.violet },
  { key: 'goalkeeping', label: 'Portería', color: '#ec4899' },
  { key: 'result', label: 'Resultado', color: palette.amber },
  { key: 'discipline', label: 'Disciplina', color: palette.rose },
] as const;

/** Desglose de la nota: cuánto suma o resta cada bloque sobre la base de 6,0 en cada partido. */
export function ratingBreakdownOption(points: PlayerMatchPointDto[], size: ChartSize = UNMEASURED): EChartsOption {
  const played = points.filter((p) => p.rating);
  const categories = played.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const { legend, top } = topLegend(breakdownBlocks.map((b) => b.label), size, true);

  return {
    grid: isCompact(size) ? { left: 32, right: 8, top, bottom: 40 } : { left: 40, right: 16, top, bottom: 44 },
    legend,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (raw: unknown) => {
        const params = raw as AxisTooltipParam[];
        const point = played[params[0].dataIndex];
        const lines = params
          .filter((p) => typeof p.value === 'number' && p.value !== 0)
          .map((p) => `${dot(p.color)}${p.seriesName}: <b>${(p.value as number) > 0 ? '+' : ''}${n2(p.value as number)}</b>`);
        return `<b>J${point.match.matchday}</b> · ${versus(point.home, point.opponentName)}<br/>` +
          `Base 6,0<br/>${lines.join('<br/>')}<br/>${dot(ratingColor(point.rating!.total))}Nota <b>${n1(point.rating!.total)}</b>`;
      },
    },
    xAxis: { type: 'category', data: categories },
    yAxis: { type: 'value', name: 'sobre 6,0', nameTextStyle: { align: 'left' }, axisLabel: { formatter: (v: number) => (v > 0 ? `+${v}` : `${v}`) } },
    series: breakdownBlocks.map((block) => ({
      name: block.label,
      type: 'bar' as const,
      stack: 'nota',
      barMaxWidth: 28,
      itemStyle: { color: block.color, borderRadius: 3 },
      emphasis: { focus: 'series' as const },
      data: played.map((p) => p.rating![block.key]),
    })),
  };
}

/** Goles y asistencias por partido (barras) y minutos jugados (línea, eje derecho). */
export function contributionsOption(points: PlayerMatchPointDto[], size: ChartSize = UNMEASURED): EChartsOption {
  const categories = points.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const { legend, top } = topLegend(['Goles', 'Asistencias de gol', 'Minutos'], size, true);

  return {
    grid: isCompact(size) ? { left: 24, right: 32, top, bottom: 40 } : { left: 32, right: 40, top, bottom: 44 },
    legend,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'category', data: categories },
    yAxis: [
      { type: 'value', minInterval: 1, name: 'G / A', nameTextStyle: { align: 'left' } },
      { type: 'value', max: 120, interval: 30, name: 'min', nameTextStyle: { align: 'right' }, splitLine: { show: false } },
    ],
    series: [
      { name: 'Goles', type: 'bar', stack: 'ga', barMaxWidth: 24, itemStyle: { color: palette.emerald }, data: points.map((p) => p.performance?.goals ?? 0) },
      { name: 'Asistencias de gol', type: 'bar', stack: 'ga', barMaxWidth: 24, itemStyle: { color: palette.sky }, data: points.map((p) => p.performance?.assists ?? 0) },
      {
        name: 'Minutos',
        type: 'line',
        yAxisIndex: 1,
        step: 'middle',
        symbol: 'none',
        lineStyle: { width: 2, color: palette.slate, type: 'dotted' },
        itemStyle: { color: palette.slate },
        data: points.map((p) => p.performance?.minutesPlayed ?? 0),
      },
    ],
  };
}
