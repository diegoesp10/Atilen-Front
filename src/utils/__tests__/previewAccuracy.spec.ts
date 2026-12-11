import { describe, expect, it } from 'vitest';
import { accuracyByConfidenceOption, accuracyByLeagueHeight, accuracyByLeagueOption, accuracyByMatchdayOption } from '@/charts/previewAccuracy';
import type { PreviewTallyDto } from '@/types/api';
import { confidenceLabel, confidenceShort, exactRate, hitRate, homeRate, matchCount, missRate, percent } from '@/utils/previewAccuracy';

const tally = (matches: number, hits: number, extra: Partial<PreviewTallyDto> = {}): PreviewTallyDto => ({
  matches, hits, misses: matches - hits, exactScores: 0, homeWins: 0, draws: 0, ...extra,
});

describe('aciertos de la previa', () => {
  it('cuenta acertó, falló, exacto y siempre el local sobre los partidos jugados', () => {
    const t = tally(1126, 581, { exactScores: 114, homeWins: 489 });
    expect(percent(hitRate(t))).toBe('52 %');
    expect(percent(missRate(t))).toBe('48 %');
    expect(percent(exactRate(t))).toBe('10 %');
    expect(percent(homeRate(t))).toBe('43 %');
    // Sin partidos no hay división por cero.
    expect(hitRate(tally(0, 0))).toBe(0);
    // Por debajo del 10 %, con un decimal.
    expect(percent(0.045)).toBe('4,5 %');
  });

  it('nombra los tramos de confianza como se leen', () => {
    expect(confidenceLabel({ fromPercent: 0, toPercent: 40 })).toBe('Menos del 40 %');
    expect(confidenceLabel({ fromPercent: 50, toPercent: 60 })).toBe('50–60 %');
    expect(confidenceLabel({ fromPercent: 70, toPercent: null })).toBe('70 % o más');
    expect(confidenceShort({ fromPercent: 0, toPercent: 40 })).toBe('< 40');
    expect(confidenceShort({ fromPercent: 50, toPercent: 60 })).toBe('50–60');
    expect(confidenceShort({ fromPercent: 70, toPercent: null })).toBe('≥ 70');
  });

  it('acumula jornada a jornada y deja fuera los tramos sin partidos', () => {
    const option = accuracyByMatchdayOption(
      [{ matchday: 1, tally: tally(10, 3) }, { matchday: 2, tally: tally(10, 7) }],
      { name: '1ª AsturFútbol', matchdays: [{ matchday: 2, tally: tally(4, 4) }] },
      'dark',
    );
    const series = option.series as { name: string; data: (number | null)[] }[];
    expect(series.map((s) => s.name)).toEqual(['En la jornada', 'Acumulado', '1ª AsturFútbol']);
    expect(series[0].data).toEqual([30, 70]);
    expect(series[1].data).toEqual([30, 50]);
    // La liga no jugó la jornada 1: sin punto hasta la 2.
    expect(series[2].data).toEqual([null, 100]);

    const bands = accuracyByConfidenceOption([
      { fromPercent: 0, toPercent: 40, averageProbability: 0.38, tally: tally(0, 0) },
      { fromPercent: 40, toPercent: 50, averageProbability: 0.45, tally: tally(100, 41) },
    ], 'light');
    expect((bands.xAxis as { data: string[] }).data).toEqual(['40–50 %']);
    expect((bands.series as { data: number[] }[]).map((s) => s.data)).toEqual([[45], [41]]);
  });
});

describe('aciertos de la previa en estrecho', () => {
  it('pone el nombre de cada liga encima de su barra y quita las cifras que se pisarían', () => {
    const leagues = [
      { competitionId: 'a', name: '1ª RFEF', territory: { id: 't', name: 'Nacional', kind: 'National' }, tally: tally(10, 4) },
      { competitionId: 'b', name: '3ª AsturFútbol · Grupo 1', territory: { id: 't', name: 'Asturias', kind: 'Regional' }, tally: tally(10, 7) },
    ] as Parameters<typeof accuracyByLeagueOption>[0];
    const wide = accuracyByLeagueOption(leagues, tally(20, 11), 'b', 'dark');
    const compact = accuracyByLeagueOption(leagues, tally(20, 11), 'b', 'dark', true);
    expect((wide.yAxis as { axisLabel: { inside?: boolean; width?: number } }).axisLabel).toMatchObject({ width: 176 });
    expect((compact.yAxis as { axisLabel: { inside?: boolean } }).axisLabel.inside).toBe(true);
    expect(accuracyByLeagueHeight(10, true)).toBeGreaterThan(accuracyByLeagueHeight(10, false));

    const bands = accuracyByConfidenceOption([{ fromPercent: 70, toPercent: null, averageProbability: 0.8, tally: tally(10, 8) }], 'dark', true);
    expect((bands.xAxis as { data: string[] }).data).toEqual(['≥ 70']);
    expect((bands.series as { label: { show: boolean } }[]).every((s) => !s.label.show)).toBe(true);
  });
});

describe('matchCount', () => {
  it('dice «1 partido» en singular y separa los miles', () => {
    expect(matchCount(1)).toBe('1 partido');
    expect(matchCount(0)).toBe('0 partidos');
    expect(matchCount(1154)).toBe(`${(1154).toLocaleString('es-ES')} partidos`);
  });
});
