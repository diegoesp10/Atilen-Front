// Gráficos de los aciertos de la previa (Apache ECharts): funciones puras que reciben los DTOs de la API.
import type { EChartsOption } from 'echarts';
import { linearGradient } from './gradient';
import { chartPalettes, palette, type ChartTheme } from './theme';
import type { PreviewConfidenceDto, PreviewLeagueTallyDto, PreviewMatchdayTallyDto, PreviewTallyDto } from '@/types/api';
import { RANDOM_RATE, confidenceLabel, confidenceShort, count, exactRate, hitRate, homeRate, percent } from '@/utils/previewAccuracy';

export const accuracyColors = {
  hit: palette.emerald,
  miss: palette.rose,
  /** La liga elegida, frente a todas. */
  league: palette.cyan,
  all: palette.sky,
  claimed: palette.slate,
};

const dot = (color: string) =>
  `<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${color};margin-right:6px"></span>`;

const toPct = (value: number) => Math.round(value * 1000) / 10;

const tallyLines = (tally: PreviewTallyDto) =>
  `${dot(accuracyColors.hit)}Acertó <b>${count(tally.hits)}</b> de ${count(tally.matches)} (<b>${percent(hitRate(tally))}</b>)<br/>`
  + `${dot(accuracyColors.miss)}Falló ${count(tally.misses)}<br/>`
  + `Resultado exacto: ${count(tally.exactScores)} (${percent(exactRate(tally))})<br/>`
  + `Siempre el local: ${percent(homeRate(tally))}`;

/** Una línea discontinua de referencia con su nombre a la derecha. */
const reference = (value: number, label: string, color: string) => ({
  silent: true,
  symbol: 'none',
  lineStyle: { type: 'dashed' as const, color, width: 1.5 },
  label: { formatter: label, color, fontSize: 10, position: 'insideEndTop' as const },
  data: [{ yAxis: value }],
});

/** Alto del gráfico de cada liga: en estrecho, cada liga lleva su nombre encima de la barra. */
export const accuracyByLeagueHeight = (leagues: number, compact: boolean) => (compact ? leagues * 50 + 28 : leagues * 38 + 50);

/**
 * Lo que acierta la previa en cada liga, en el orden de la app, con la elegida resaltada y la media de todas. En estrecho
 * (`compact`), el nombre de cada liga va encima de su barra para que la barra tenga todo el ancho.
 */
export function accuracyByLeagueOption(
  leagues: PreviewLeagueTallyDto[], total: PreviewTallyDto, highlightId: string | null, theme: ChartTheme, compact = false,
): EChartsOption {
  const colors = chartPalettes[theme];
  const all = toPct(hitRate(total));
  const nameColor = (_: unknown, index?: number) => (leagues[index ?? 0]?.competitionId === highlightId ? accuracyColors.league : colors.text);
  return {
    grid: compact ? { left: 0, right: 40, top: 24, bottom: 4 } : { left: 8, right: 48, top: 24, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const index = (Array.isArray(params) ? params[0] : params)?.dataIndex ?? 0;
        const league = leagues[index];
        return `<b>${league.name}</b><br/>${tallyLines(league.tally)}`;
      },
    },
    xAxis: { type: 'value', min: 0, max: 100, axisLabel: { show: !compact, formatter: '{value} %' } },
    yAxis: {
      type: 'category',
      inverse: true,
      data: leagues.map((l) => l.name),
      axisTick: { show: !compact },
      axisLabel: compact
        ? { inside: true, align: 'left', verticalAlign: 'bottom', padding: [0, 0, 15, 0], fontSize: 11, color: nameColor, fontWeight: 500 }
        : { width: 176, overflow: 'break', lineHeight: 14, fontSize: 12, color: nameColor, fontWeight: 500 },
    },
    series: [{
      type: 'bar',
      barCategoryGap: compact ? '58%' : '35%',
      data: leagues.map((l) => {
        const color = l.competitionId === highlightId ? accuracyColors.league : accuracyColors.hit;
        return {
          value: toPct(hitRate(l.tally)),
          itemStyle: { color: linearGradient(1, 0, [{ offset: 0, color: `${color}66` }, { offset: 1, color }]), borderRadius: [0, 6, 6, 0] },
        };
      }),
      label: { show: true, position: 'right', color: colors.textMuted, fontSize: 11, formatter: (p: { value: unknown }) => `${Math.round(Number(p.value))} %` },
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { type: 'dashed', color: accuracyColors.all, width: 1.5 },
        label: { formatter: `Todas: ${Math.round(all)} %`, color: accuracyColors.all, fontSize: 10, position: 'start' },
        data: [{ xAxis: all }],
      },
    }],
    animationDuration: 800,
    animationEasing: 'cubicOut',
  };
}

const accumulated = (days: PreviewMatchdayTallyDto[], matchdays: number[]) => {
  const byDay = new Map(days.map((d) => [d.matchday, d.tally]));
  let hits = 0;
  let matches = 0;
  return matchdays.map((day) => {
    const tally = byDay.get(day);
    hits += tally?.hits ?? 0;
    matches += tally?.matches ?? 0;
    return matches > 0 ? toPct(hits / matches) : null;
  });
};

/**
 * Jornada a jornada, todas las ligas juntas: lo que acertó en cada jornada (barras) y lo acumulado (línea), y lo acumulado
 * de la liga elegida. La jornada 1 se adivina casi a ciegas: con cada jornada la previa sabe más.
 */
export function accuracyByMatchdayOption(
  all: PreviewMatchdayTallyDto[], league: { name: string; matchdays: PreviewMatchdayTallyDto[] } | null, theme: ChartTheme, compact = false,
): EChartsOption {
  const colors = chartPalettes[theme];
  const matchdays = all.map((d) => d.matchday);
  const tallies = new Map(all.map((d) => [d.matchday, d.tally]));
  const leagueTallies = new Map((league?.matchdays ?? []).map((d) => [d.matchday, d.tally]));
  return {
    // En estrecho la leyenda baja a dos líneas: el gráfico empieza más abajo para no pisarla.
    grid: { left: 8, right: 16, top: compact ? 64 : 40, bottom: 8, containLabel: true },
    legend: { top: 0, left: 0, data: ['En la jornada', 'Acumulado', ...(league ? [league.name] : [])] },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const index = (Array.isArray(params) ? params[0] : params)?.dataIndex ?? 0;
        const day = matchdays[index];
        const tally = tallies.get(day)!;
        const mine = leagueTallies.get(day);
        const rows = (Array.isArray(params) ? params : [params])
          .filter((p) => p.seriesName !== 'En la jornada' && p.value !== null && p.value !== undefined)
          .map((p) => `${dot(typeof p.color === 'string' ? p.color : '')}${p.seriesName} (acumulado): <b>${Math.round(Number(p.value))} %</b>`)
          .join('<br/>');
        return `<b>Jornada ${day}</b><br/>${dot(accuracyColors.hit)}Todas las ligas: <b>${percent(hitRate(tally))}</b> (${count(tally.hits)} de ${count(tally.matches)})`
          + (mine && league ? `<br/>${dot(accuracyColors.league)}${league.name}: ${count(mine.hits)} de ${count(mine.matches)}` : '')
          + (rows ? `<br/>${rows}` : '');
      },
    },
    xAxis: { type: 'category', data: matchdays.map((d) => `J${d}`) },
    yAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value} %' } },
    series: [
      {
        name: 'En la jornada',
        type: 'bar',
        barCategoryGap: '30%',
        itemStyle: { color: linearGradient(0, 1, [{ offset: 0, color: accuracyColors.hit }, { offset: 1, color: `${accuracyColors.hit}55` }]), borderRadius: [5, 5, 0, 0] },
        data: all.map((d) => toPct(hitRate(d.tally))),
        markLine: reference(toPct(RANDOM_RATE), 'Al azar', colors.textMuted),
      },
      {
        name: 'Acumulado',
        type: 'line',
        smooth: 0.3,
        showSymbol: matchdays.length <= 20,
        symbolSize: 6,
        lineStyle: { width: 3, color: accuracyColors.all },
        itemStyle: { color: accuracyColors.all },
        data: accumulated(all, matchdays),
      },
      ...(league
        ? [{
            name: league.name,
            type: 'line' as const,
            smooth: 0.3,
            showSymbol: matchdays.length <= 20,
            symbolSize: 6,
            connectNulls: true,
            lineStyle: { width: 3, color: accuracyColors.league },
            itemStyle: { color: accuracyColors.league },
            data: accumulated(league.matchdays, matchdays),
          }]
        : []),
    ],
    animationDuration: 900,
  };
}

/**
 * Lo que decía la previa frente a lo que acertó, por tramos de lo clara que veía su resultado: bien medida, las dos barras de
 * cada tramo se parecen, y cuanto más clara la veía, más acierta.
 */
export function accuracyByConfidenceOption(bands: PreviewConfidenceDto[], theme: ChartTheme, compact = false): EChartsOption {
  const colors = chartPalettes[theme];
  const shown = bands.filter((b) => b.tally.matches > 0);
  // En estrecho, sin cifras encima de las barras (se pisarían) y con los tramos en corto; el detalle, en el globo.
  const label = { show: !compact, position: 'top' as const, color: colors.textMuted, fontSize: 10, formatter: (p: { value: unknown }) => `${Math.round(Number(p.value))} %` };
  return {
    grid: { left: 8, right: 8, top: compact ? 64 : 40, bottom: 8, containLabel: true },
    legend: { top: 0, left: 0, data: ['Lo que daba la previa', 'Lo que acertó'] },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const index = (Array.isArray(params) ? params[0] : params)?.dataIndex ?? 0;
        const band = shown[index];
        return `<b>Daba a su resultado ${confidenceLabel(band).toLowerCase()}</b><br/>`
          + `${dot(accuracyColors.claimed)}De media daba un <b>${percent(band.averageProbability)}</b><br/>`
          + `${dot(accuracyColors.hit)}Acertó <b>${count(band.tally.hits)}</b> de ${count(band.tally.matches)} (<b>${percent(hitRate(band.tally))}</b>)`;
      },
    },
    xAxis: {
      type: 'category',
      data: shown.map((b) => (compact ? confidenceShort(b) : confidenceLabel(b))),
      axisLabel: compact
        ? { interval: 0, rotate: 45, fontSize: 10 }
        : { interval: 0, width: 72, overflow: 'break', lineHeight: 13, fontSize: 11 },
    },
    yAxis: { type: 'value', min: 0, max: 100, axisLabel: { formatter: '{value} %' } },
    series: [
      {
        name: 'Lo que daba la previa',
        type: 'bar',
        barGap: '10%',
        itemStyle: { color: `${accuracyColors.claimed}99`, borderRadius: [5, 5, 0, 0] },
        label,
        data: shown.map((b) => toPct(b.averageProbability)),
      },
      {
        name: 'Lo que acertó',
        type: 'bar',
        itemStyle: { color: linearGradient(0, 1, [{ offset: 0, color: accuracyColors.hit }, { offset: 1, color: `${accuracyColors.hit}66` }]), borderRadius: [5, 5, 0, 0] },
        label,
        data: shown.map((b) => toPct(hitRate(b.tally))),
      },
    ],
    animationDuration: 800,
  };
}
