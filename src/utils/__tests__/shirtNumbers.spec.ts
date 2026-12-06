import { describe, expect, it } from 'vitest';
import type { RosterEntryDto, ShirtNumberUsageDto } from '@/types/api';
import { shirtNumberRows, sharesOf100 } from '@/utils/shirtNumbers';

const player = (id: string, fullName: string, shirtNumbers: ShirtNumberUsageDto[]): RosterEntryDto => ({
  id,
  fullName,
  position: null,
  managedByClub: false,
  photoUrl: null,
  stats: null,
  shirtNumbers,
});

const used = (number: number, matches: number, percentage: number): ShirtNumberUsageDto => ({ number, matches, percentage });

describe('sharesOf100', () => {
  it('reparte en proporción y siempre suma 100', () => {
    expect(sharesOf100([9, 3, 1])).toEqual([69, 23, 8]);
    expect(sharesOf100([10, 2])).toEqual([83, 17]);
    expect(sharesOf100([1, 1, 1])).toEqual([34, 33, 33]);
    expect(sharesOf100([2, 1])).toEqual([67, 33]);
    expect(sharesOf100([7])).toEqual([100]);
  });

  it('da el punto que falta al de mayor resto, no al primero', () => {
    // 1/7 = 14,29; 2/7 = 28,57; 4/7 = 57,14: el que se queda más lejos de su entero es el 28,57.
    expect(sharesOf100([4, 2, 1])).toEqual([57, 29, 14]);
  });

  it('no sale 99 ni 101 en ningún reparto pequeño', () => {
    for (let a = 1; a <= 12; a++)
      for (let b = 0; b <= 12; b++)
        for (let c = 0; c <= 12; c++) expect(sharesOf100([a, b, c]).reduce((sum, s) => sum + s, 0)).toBe(100);
  });

  it('sin nada que repartir, todo a 0', () => {
    expect(sharesOf100([])).toEqual([]);
    expect(sharesOf100([0, 0])).toEqual([0, 0]);
  });
});

describe('shirtNumberRows', () => {
  // El 8 del ejemplo: 9 partidos de uno, 3 de otro y 1 de un tercero, que también llevó el 6 y el 9.
  const roster = [
    player('toral', 'Roberto Toral Gómez', [used(8, 9, 100)]),
    player('espina', 'Diego Espina', [used(8, 3, 100)]),
    player('cirisuelo', 'Juan Cirisuelo García', [used(9, 3, 38), used(6, 1, 12), used(8, 1, 12)]),
    player('cabal', 'Nacho Cabal', [used(9, 9, 90), used(4, 1, 10)]),
    player('sin-dorsal', 'Sin Dorsal', []),
  ];

  it('da a cada jugador su parte de los usos del número, no la de sus partidos', () => {
    const eight = shirtNumberRows(roster).find((r) => r.number === 8)!;
    expect(eight.matches).toBe(13);
    expect(eight.wearers.map((w) => [w.entry.id, w.matches, w.share])).toEqual([
      ['toral', 9, 69],
      ['espina', 3, 23],
      ['cirisuelo', 1, 8],
    ]);
  });

  it('los de cada número suman 100 y un número de uno solo es su 100 %', () => {
    const rows = shirtNumberRows(roster);
    expect(rows.map((r) => r.number)).toEqual([4, 6, 8, 9]);
    for (const row of rows) expect(row.wearers.reduce((sum, w) => sum + w.share, 0)).toBe(100);
    expect(rows.find((r) => r.number === 9)!.wearers.map((w) => [w.entry.id, w.share])).toEqual([
      ['cabal', 75],
      ['cirisuelo', 25],
    ]);
    expect(rows.find((r) => r.number === 4)!.wearers.map((w) => [w.entry.id, w.share])).toEqual([['cabal', 100]]);
  });

  it('a igualdad de partidos, primero aquel para el que el número es más suyo', () => {
    const rows = shirtNumberRows([
      player('a', 'Aldo Fabián', [used(5, 5, 83), used(3, 1, 17)]),
      player('b', 'Guillermo Cavia Castro', [used(5, 5, 100)]),
    ]);
    expect(rows.find((r) => r.number === 5)!.wearers.map((w) => [w.entry.id, w.share])).toEqual([
      ['b', 50],
      ['a', 50],
    ]);
  });

  it('sin dorsales en las actas, no hay filas', () => {
    expect(shirtNumberRows([player('x', 'Sin Actas', [])])).toEqual([]);
  });
});
