import { linearGradient } from '../gradient';
import { isCompact, UNMEASURED, type ChartSize } from '../layout';
import { chartPalettes, palette, ratingColor, type ChartTheme } from '../theme';
import { n1, type AxisTooltipParam } from './helpers';
import type { EChartsOption } from 'echarts';
import type { SquadPlayerStatsDto } from '@/types/api';

// ------------------------------------------------------------------ rankings de la plantilla

/**
 * Las filas de un ranking de barras, de abajo arriba: las primeras `limit` y, si quien mira (`highlightId`) se queda fuera,
 * él en el último hueco, para que siempre se vea dónde está.
 */
function rankedWithMe(rows: SquadPlayerStatsDto[], limit: number, highlightId: string | null | undefined): SquadPlayerStatsDto[] {
  const top = rows.slice(0, limit);
  const me = highlightId ? rows.find((r) => r.player.id === highlightId) : undefined;
  return (me && !top.includes(me) ? [...top.slice(0, limit - 1), me] : top).reverse();
}

// En el móvil el nombre va encima de su barra (una línea de letra y la barra debajo) y la barra tiene todo el ancho: al
// lado, el nombre en dos líneas dejaba la barra en un tercio y los números del eje montados unos sobre otros.
const BAR_PX = 14;
const COMPACT_ROW_PX = 44;
const COMPACT_AXIS_PX = 28;

/**
 * Alto de un ranking de barras horizontales: 30 px por fila, para que un nombre largo quepa en dos líneas; en el móvil,
 * con el nombre encima de la barra, cada fila es más alta.
 */
export const rankingChartHeight = (rows: number, size: ChartSize = UNMEASURED) =>
  isCompact(size) ? rows * COMPACT_ROW_PX + COMPACT_AXIS_PX : Math.max(220, rows * 30);

/** Quién entra en el ranking de nota media: con nota y al menos 90'. */
export const ratingRankingPool = (rows: SquadPlayerStatsDto[]) => rows.filter((r) => r.stats.averageRating !== null && r.stats.minutes >= 90);

/**
 * Etiqueta del eje con el nombre de quien mira en negrita; un nombre largo baja de línea (nunca «…»). En el móvil va
 * encima de su barra, con todo el ancho.
 */
function highlightLabel(ranked: SquadPlayerStatsDto[], highlightId: string | null | undefined, theme: ChartTheme, size: ChartSize) {
  const formatter = (value: string, index: number) => (highlightId && ranked[index]?.player.id === highlightId ? `{me|${value}}` : value);
  const rich = { me: { fontWeight: 'bold', color: chartPalettes[theme].textStrong, lineHeight: 13 } };
  if (isCompact(size)) {
    return {
      inside: true,
      align: 'left',
      verticalAlign: 'bottom',
      padding: [0, 0, BAR_PX / 2 + 4, 0],
      width: Math.max(0, size.width - 16),
      overflow: 'break',
      lineHeight: 13,
      color: chartPalettes[theme].text,
      formatter,
      rich,
    };
  }
  return { width: 130, overflow: 'break', lineHeight: 13, formatter, rich };
}

/** Rejilla y eje de valores de un ranking: en el móvil, de borde a borde y con pocas marcas en el eje. */
function rankingFrame(size: ChartSize, right: number) {
  return isCompact(size)
    ? { grid: { left: 4, right, top: 4, bottom: COMPACT_AXIS_PX - 4 }, splitNumber: 3 }
    : { grid: { left: 8, right, top: 8, bottom: 8, containLabel: true }, splitNumber: undefined };
}

/** Minutos jugados por jugador (barras horizontales), con el porcentaje de participación. */
export function minutesBarsOption(
  rows: SquadPlayerStatsDto[], limit = 16, theme: ChartTheme = 'light', highlightId?: string | null, size: ChartSize = UNMEASURED,
): EChartsOption {
  const colors = chartPalettes[theme];
  const top = rankedWithMe(rows.filter((r) => r.stats.minutes > 0).sort((a, b) => b.stats.minutes - a.stats.minutes), limit, highlightId);
  const bar = linearGradient(1, 0, [{ offset: 0, color: '#6ee7b7' }, { offset: 1, color: palette.emerald }]);
  const frame = rankingFrame(size, 44);

  return {
    grid: frame.grid,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (raw: unknown) => {
        const [p] = raw as AxisTooltipParam[];
        const row = top[p.dataIndex];
        return `<b>${row.player.fullName}</b><br/>${row.stats.minutes}' · ${row.stats.matchesLogged} partidos (${row.stats.starts} titular)<br/>` +
          `Participación: <b>${Math.round(row.impact.participationPct)} %</b>`;
      },
    },
    xAxis: { type: 'value', splitNumber: frame.splitNumber, splitLine: { lineStyle: { type: 'dashed', color: colors.gridLine } } },
    yAxis: { type: 'category', data: top.map((r) => r.player.fullName), axisLabel: highlightLabel(top, highlightId, theme, size) },
    series: [
      {
        type: 'bar',
        barMaxWidth: isCompact(size) ? BAR_PX : 16,
        label: { show: true, position: 'right', formatter: (p: { dataIndex: number }) => `${Math.round(top[p.dataIndex].impact.participationPct)} %`, color: colors.textMuted, fontSize: 11 },
        // Quien mira, en azul; el resto, en verde.
        data: top.map((r) => ({
          value: r.stats.minutes,
          itemStyle: { borderRadius: [0, 6, 6, 0], color: r.player.id === highlightId ? palette.sky : bar },
        })),
      },
    ],
  } as EChartsOption;
}

/** Ranking de nota media (jugadores con al menos 90'), cada barra con el color de su nota. */
export function ratingRankingOption(
  rows: SquadPlayerStatsDto[], limit = 12, theme: ChartTheme = 'light', highlightId?: string | null, size: ChartSize = UNMEASURED,
): EChartsOption {
  const colors = chartPalettes[theme];
  const ranked = rankedWithMe(
    ratingRankingPool(rows).sort((a, b) => b.stats.averageRating! - a.stats.averageRating!),
    limit,
    highlightId,
  );
  const frame = rankingFrame(size, 36);

  return {
    grid: frame.grid,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v) => n1(Number(v)) },
    xAxis: { type: 'value', min: 3, max: 10, splitLine: { lineStyle: { type: 'dashed', color: colors.gridLine } } },
    yAxis: { type: 'category', data: ranked.map((r) => r.player.fullName), axisLabel: highlightLabel(ranked, highlightId, theme, size) },
    series: [
      {
        type: 'bar',
        barMaxWidth: isCompact(size) ? BAR_PX : 16,
        label: { show: true, position: 'right', formatter: (p: { value: number }) => n1(p.value), fontWeight: 600, color: colors.text },
        // La barra de quien mira lleva un borde: el color ya es el de su nota.
        data: ranked.map((r) => ({
          value: r.stats.averageRating!,
          itemStyle: {
            color: ratingColor(r.stats.averageRating),
            borderRadius: [0, 6, 6, 0],
            ...(r.player.id === highlightId ? { borderColor: colors.textStrong, borderWidth: 2 } : {}),
          },
        })),
      },
    ],
  } as EChartsOption;
}
