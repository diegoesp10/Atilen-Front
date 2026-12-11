import { COMPACT_LEGEND, isCompact, legendHeight, legendStyleOption, UNMEASURED, type ChartSize } from '../layout';
import { chartPalettes, palette, ratingColor, seriesColors, textOnColor, type ChartTheme } from '../theme';
import {
  dot,
  matchLabel,
  n1,
  outcomeColor,
  outcomeLetter,
  topLegend,
  verticalGradient,
  versus,
  visualMapRating,
  type AxisTooltipParam,
} from './helpers';
import type { EChartsOption } from 'echarts';
import type { SquadPlayerStatsDto, SquadTimelinePointDto } from '@/types/api';

// ------------------------------------------------------------------ equipo

/** Goles a favor y en contra por partido (barras) y puntos acumulados (línea, eje derecho). */
export function teamResultsOption(points: SquadTimelinePointDto[], size: ChartSize = UNMEASURED): EChartsOption {
  const categories = points.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const compact = isCompact(size);
  const { legend, top } = topLegend(['A favor', 'En contra', 'Puntos acumulados'], size, true);

  return {
    grid: compact ? { left: 24, right: 28, top, bottom: 40 } : { left: 32, right: 44, top, bottom: 44 },
    legend,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (raw: unknown) => {
        const [first] = raw as AxisTooltipParam[];
        const p = points[first.dataIndex];
        return `<b>J${p.match.matchday}</b> · ${versus(p.home, p.opponentName)}<br/>` +
          `${dot(outcomeColor[p.outcome])}<b>${p.goalsFor}-${p.goalsAgainst}</b> (${outcomeLetter[p.outcome]}) · +${p.points} pts<br/>` +
          `Acumulado: <b>${p.cumulativePoints} pts</b>`;
      },
    },
    xAxis: { type: 'category', data: categories },
    // Los nombres de los ejes, hacia dentro del dibujo: en el móvil, centrados en el eje, se salían por los lados.
    yAxis: [
      { type: 'value', minInterval: 1, name: 'goles', nameTextStyle: { align: 'left' } },
      { type: 'value', minInterval: 1, name: 'puntos', nameTextStyle: { align: 'right' }, splitLine: { show: false } },
    ],
    series: [
      { name: 'A favor', type: 'bar', barMaxWidth: 18, barGap: '15%', itemStyle: { color: palette.emerald }, data: points.map((p) => p.goalsFor) },
      { name: 'En contra', type: 'bar', barMaxWidth: 18, itemStyle: { color: palette.rose }, data: points.map((p) => p.goalsAgainst) },
      {
        name: 'Puntos acumulados',
        type: 'line',
        yAxisIndex: 1,
        symbolSize: compact ? 7 : 9,
        itemStyle: { color: palette.amber },
        lineStyle: { color: palette.amber, width: 3 },
        areaStyle: { color: verticalGradient(palette.amber, 0.18) },
        data: points.map((p) => ({
          value: p.cumulativePoints,
          itemStyle: { color: outcomeColor[p.outcome], borderColor: '#fff', borderWidth: compact ? 1.5 : 2 },
        })),
      },
    ],
  };
}

/** Nota media del equipo en cada partido con acta, y la mejor nota del partido. */
export function teamRatingOption(points: SquadTimelinePointDto[], size: ChartSize = UNMEASURED): EChartsOption {
  const withSheet = points.filter((p) => p.averageRating !== null);
  const categories = withSheet.map((p) => matchLabel(p.match.matchday, p.opponentShortName));
  const compact = isCompact(size);
  const { legend, top } = topLegend(['Media del equipo', 'Mejor nota'], size);

  return {
    grid: compact ? { left: 28, right: 8, top, bottom: 40 } : { left: 36, right: 16, top, bottom: 44 },
    legend,
    tooltip: {
      trigger: 'axis',
      formatter: (raw: unknown) => {
        const [first] = raw as AxisTooltipParam[];
        const p = withSheet[first.dataIndex];
        return `<b>J${p.match.matchday}</b> · ${versus(p.home, p.opponentName)} (${p.goalsFor}-${p.goalsAgainst})<br/>` +
          `${dot(ratingColor(p.averageRating))}Media del equipo: <b>${n1(p.averageRating!)}</b><br/>` +
          `${dot(ratingColor(p.bestRating))}Mejor: <b>${p.bestPlayerName ?? '—'}</b> ${p.bestRating !== null ? n1(p.bestRating) : ''}<br/>` +
          `${p.playersUsed} jugadores utilizados`;
      },
    },
    visualMap: visualMapRating(0),
    xAxis: { type: 'category', data: categories, boundaryGap: true },
    yAxis: { type: 'value', min: 3, max: 10, interval: 1 },
    series: [
      { name: 'Media del equipo', type: 'line', symbolSize: compact ? 8 : 10, data: withSheet.map((p) => p.averageRating), areaStyle: { color: verticalGradient(palette.sky, 0.2) } },
      {
        name: 'Mejor nota',
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: compact ? 11 : 14,
        itemStyle: { color: palette.violet, borderColor: '#fff', borderWidth: 1.5 },
        data: withSheet.map((p) => p.bestRating),
      },
    ],
  };
}

/** Reparto de los goles (o goles + asistencias) entre los jugadores. */
/** Alto del dibujo del reparto de goles en el móvil, sin la leyenda (que va debajo, en todas las líneas que necesite). */
const DONUT_PX = 260;

type DonutMetric = 'goals' | 'goalContributions';

/** Los que han marcado (o participado en algún gol), de más a menos. */
function donutData(rows: SquadPlayerStatsDto[], metric: DonutMetric) {
  return rows
    .map((r) => ({ name: r.player.fullName, value: r.stats[metric] }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
}

/** En la leyenda, nombre y primer apellido con su cifra: «Mateo García · 3». */
const donutLegendLabel = (name: string, value: number) => `${name.split(' ').slice(0, 2).join(' ')} · ${value}`;

/** Alto del reparto de goles: en el móvil crece con la leyenda, que se ve entera en vez de pasar páginas. */
export function goalsDonutHeight(rows: SquadPlayerStatsDto[], metric: DonutMetric, size: ChartSize = UNMEASURED): number {
  if (!isCompact(size)) return 300;
  const labels = donutData(rows, metric).map((d) => donutLegendLabel(d.name, d.value));
  return DONUT_PX + legendHeight(labels, size.width, COMPACT_LEGEND);
}

export function goalsDonutOption(rows: SquadPlayerStatsDto[], metric: DonutMetric, theme: ChartTheme = 'light', size: ChartSize = UNMEASURED): EChartsOption {
  const colors = chartPalettes[theme];
  const data = donutData(rows, metric);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const compact = isCompact(size);
  const legendLabel = (name: string) => donutLegendLabel(name, data.find((d) => d.name === name)?.value ?? 0);
  // En el móvil, el anillo en un cuadro fijo arriba (en píxeles) y la leyenda debajo, en varias líneas.
  const outer = Math.min(size.width, DONUT_PX) / 2 - 16;
  const ring = compact ? { radius: [Math.round(outer * 0.64), Math.round(outer)], center: [size.width / 2, DONUT_PX / 2] } : { radius: ['46%', '72%'], center: ['50%', '42%'] };

  return {
    tooltip: { trigger: 'item', formatter: '{b}: <b>{c}</b> ({d} %)' },
    legend: compact ? { type: 'plain', bottom: 0, ...legendStyleOption(COMPACT_LEGEND), formatter: legendLabel } : { type: 'scroll', bottom: 0, formatter: legendLabel },
    title: {
      text: String(total),
      subtext: metric === 'goals' ? 'goles' : 'goles + asist.',
      left: 'center',
      // Las cifras del centro miden unos 46 px de alto: centradas en el anillo.
      top: compact ? DONUT_PX / 2 - 23 : '33%',
      textStyle: { fontSize: 28, fontWeight: 700, color: colors.textStrong },
      subtextStyle: { fontSize: 12, color: colors.textMuted },
      itemGap: 2,
    },
    series: [
      {
        type: 'pie',
        ...ring,
        padAngle: 2,
        label: { show: true, position: 'inside', formatter: '{c}', fontWeight: 700, fontSize: 12 },
        labelLine: { show: false },
        emphasis: { scaleSize: 6 },
        data: data.map((item, index) => {
          const color = seriesColors[index % seriesColors.length];
          return { ...item, itemStyle: { color }, label: { color: textOnColor(color) } };
        }),
      },
    ],
  };
}
