import { chartPalettes, palette, ratingColor, seriesColors, textOnColor, type ChartTheme } from '../theme';
import {
  dot,
  matchLabel,
  n1,
  outcomeColor,
  outcomeLetter,
  verticalGradient,
  visualMapRating,
  type AxisTooltipParam,
} from './helpers';
import type { EChartsOption } from 'echarts';
import type { SquadPlayerStatsDto, SquadTimelinePointDto } from '@/types/api';

// ------------------------------------------------------------------ equipo

/** Goles a favor y en contra por partido (barras) y puntos acumulados (línea, eje derecho). */
export function teamResultsOption(points: SquadTimelinePointDto[]): EChartsOption {
  const categories = points.map((p) => matchLabel(p.match.matchday, p.opponentShortName));

  return {
    grid: { left: 32, right: 44, top: 40, bottom: 44 },
    legend: { top: 0 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (raw: unknown) => {
        const [first] = raw as AxisTooltipParam[];
        const p = points[first.dataIndex];
        return `<b>J${p.match.matchday}</b> · ${p.home ? 'vs' : '@'} ${p.opponentName}<br/>` +
          `${dot(outcomeColor[p.outcome])}<b>${p.goalsFor}-${p.goalsAgainst}</b> (${outcomeLetter[p.outcome]}) · +${p.points} pts<br/>` +
          `Acumulado: <b>${p.cumulativePoints} pts</b>`;
      },
    },
    xAxis: { type: 'category', data: categories },
    yAxis: [
      { type: 'value', minInterval: 1, name: 'goles' },
      { type: 'value', minInterval: 1, name: 'puntos', splitLine: { show: false } },
    ],
    series: [
      { name: 'A favor', type: 'bar', barMaxWidth: 18, barGap: '15%', itemStyle: { color: palette.emerald }, data: points.map((p) => p.goalsFor) },
      { name: 'En contra', type: 'bar', barMaxWidth: 18, itemStyle: { color: palette.rose }, data: points.map((p) => p.goalsAgainst) },
      {
        name: 'Puntos acumulados',
        type: 'line',
        yAxisIndex: 1,
        symbolSize: 9,
        itemStyle: { color: palette.amber },
        lineStyle: { color: palette.amber, width: 3 },
        areaStyle: { color: verticalGradient(palette.amber, 0.18) },
        data: points.map((p) => ({
          value: p.cumulativePoints,
          itemStyle: { color: outcomeColor[p.outcome], borderColor: '#fff', borderWidth: 2 },
        })),
      },
    ],
  } as EChartsOption;
}

/** Nota media del equipo en cada partido con acta, y la mejor nota del partido. */
export function teamRatingOption(points: SquadTimelinePointDto[]): EChartsOption {
  const withSheet = points.filter((p) => p.averageRating !== null);
  const categories = withSheet.map((p) => matchLabel(p.match.matchday, p.opponentShortName));

  return {
    grid: { left: 36, right: 16, top: 40, bottom: 44 },
    legend: { top: 0 },
    tooltip: {
      trigger: 'axis',
      formatter: (raw: unknown) => {
        const [first] = raw as AxisTooltipParam[];
        const p = withSheet[first.dataIndex];
        return `<b>J${p.match.matchday}</b> · ${p.home ? 'vs' : '@'} ${p.opponentName} (${p.goalsFor}-${p.goalsAgainst})<br/>` +
          `${dot(ratingColor(p.averageRating))}Media del equipo: <b>${n1(p.averageRating!)}</b><br/>` +
          `${dot(ratingColor(p.bestRating))}Mejor: <b>${p.bestPlayerName ?? '—'}</b> ${p.bestRating !== null ? n1(p.bestRating) : ''}<br/>` +
          `${p.playersUsed} jugadores utilizados`;
      },
    },
    visualMap: visualMapRating(0),
    xAxis: { type: 'category', data: categories, boundaryGap: true },
    yAxis: { type: 'value', min: 3, max: 10, interval: 1 },
    series: [
      { name: 'Media del equipo', type: 'line', symbolSize: 10, data: withSheet.map((p) => p.averageRating), areaStyle: { color: verticalGradient(palette.sky, 0.2) } },
      {
        name: 'Mejor nota',
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: 14,
        itemStyle: { color: palette.violet, borderColor: '#fff', borderWidth: 1.5 },
        data: withSheet.map((p) => p.bestRating),
      },
    ],
  } as EChartsOption;
}

/** Reparto de los goles (o goles + asistencias) entre los jugadores. */
export function goalsDonutOption(rows: SquadPlayerStatsDto[], metric: 'goals' | 'goalContributions', theme: ChartTheme = 'light'): EChartsOption {
  const colors = chartPalettes[theme];
  const data = rows
    .map((r) => ({ name: r.player.fullName, value: r.stats[metric] }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return {
    tooltip: { trigger: 'item', formatter: '{b}: <b>{c}</b> ({d} %)' },
    legend: {
      type: 'scroll',
      bottom: 0,
      formatter: (name: string) => {
        const item = data.find((d) => d.name === name);
        return `${name.split(' ').slice(0, 2).join(' ')} · ${item?.value ?? 0}`;
      },
    },
    title: {
      text: String(total),
      subtext: metric === 'goals' ? 'goles' : 'goles + asist.',
      left: 'center',
      top: '33%',
      textStyle: { fontSize: 28, fontWeight: 700, color: colors.textStrong },
      subtextStyle: { fontSize: 12, color: colors.textMuted },
      itemGap: 2,
    },
    series: [
      {
        type: 'pie',
        radius: ['46%', '72%'],
        center: ['50%', '42%'],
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
  } as EChartsOption;
}
