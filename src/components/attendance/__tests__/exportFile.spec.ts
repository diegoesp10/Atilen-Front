import { describe, expect, it } from 'vitest';
import { exportFileName } from '@/components/attendance/exportFile';
import { match, matchAttendance, team } from '@/test/factories';

// El nombre del archivo es el mismo que pone la API, para que la descarga se llame igual se abra donde se abra.
describe('nombre del archivo de la taquilla', () => {
  const game = matchAttendance({
    match: match({ homeTeam: team({ name: 'CD Vallobín' }), awayTeam: team({ name: 'Real Titánico' }), kickoffAt: '2026-11-15T23:30:00Z' }),
  });

  it('un partido: los equipos y el día en España', () => {
    expect(exportFileName('xlsx', '2026-27', null, [game])).toBe('Taquilla CD Vallobín - Real Titánico 16-11-2026.xlsx');
  });

  it('varios: el equipo, la temporada y cuántos', () => {
    expect(exportFileName('csv', '2026/27', 'CD Vallobín B', [game, game])).toBe('Taquilla CD Vallobín B 2026-27 (2 partidos).csv');
  });

  it('la temporada entera: sin cuenta, y «del club» con todos los equipos', () => {
    expect(exportFileName('xlsx', '2026-27', null, null)).toBe('Taquilla del club 2026-27.xlsx');
    expect(exportFileName('xlsx', '2026-27', 'CD Vallobín', null)).toBe('Taquilla CD Vallobín 2026-27.xlsx');
  });

  it('sin caracteres que no valgan en un nombre de archivo', () => {
    expect(exportFileName('csv', '2026-27', 'Club "A/B"', null)).toBe('Taquilla Club -A-B- 2026-27.csv');
  });
});
