import { describe, expect, it } from 'vitest';
import type { MatchSheetDto, MatchSheetEntryDto, SquadPlayerDto } from '@/types/api';
import { cannotPlay, differsFromOfficial, fromSheet, grouped, onPlayedChange, suspendedText, toEntry } from '../sheetRows';

const player = (id: string, position: SquadPlayerDto['position'], status: SquadPlayerDto['status'] = 'Active'): SquadPlayerDto => ({
  id, fullName: id, position, shirtNumber: null, source: 'Manual', linked: false, linkedPlayerName: null, status, injury: null, inviteCode: null, photoUrl: null,
});
const sheetOf = (entries: MatchSheetEntryDto[]) => ({ entries }) as unknown as MatchSheetDto;
const official = { started: true, minutesPlayed: 90, goals: 1, yellowCards: 0, redCard: false };

describe('acta interna: las filas de la tabla', () => {
  it('sin línea guardada, la fila sale en blanco con lo que dice el acta oficial', () => {
    const [row] = fromSheet(sheetOf([{ player: player('ana', 'Forward'), performance: null, calledUp: true, officialShirtNumber: 9, official }]));

    expect(row).toMatchObject({ played: false, minutesPlayed: 0, called: true, recorded: false, officialShirt: 9, official });
    expect(differsFromOfficial(row!)).toBe(true);
    expect(toEntry(row!)).toMatchObject({ squadPlayerId: 'ana', played: false, notes: null });
  });

  it('al marcar «jugó» propone 90 minutos como titular, y las notas se guardan sin espacios de sobra', () => {
    const [row] = fromSheet(sheetOf([{ player: player('ana', 'Forward'), performance: null }]));
    row!.played = true;
    row!.notes = '  Buen partido ';
    onPlayedChange(row!);

    expect(toEntry(row!)).toMatchObject({ played: true, started: true, minutesPlayed: 90, notes: 'Buen partido' });
  });

  it('un sancionado sin línea no puede salir como que jugó, y el motivo va en minúscula', () => {
    const suspension = { cause: 'YellowCards', reason: '5.ª amarilla en la jornada 7', fromMatchId: 'm', fromMatchday: 7, matches: 1, nth: 1 } as const;
    const [row] = fromSheet(sheetOf([{ player: player('ana', 'Forward'), performance: null, suspended: true, suspension, official }]));

    expect(cannotPlay(row!)).toBe(true);
    expect(differsFromOfficial(row!)).toBe(false);
    expect(suspendedText(row!)).toBe('Sancionado para este partido (5.ª amarilla en la jornada 7)');
  });

  it('agrupa por posición en su orden, los sin posición al final y los de baja aparte', () => {
    const rows = fromSheet(sheetOf([
      { player: player('del', 'Forward'), performance: null },
      { player: player('sin', null), performance: null },
      { player: player('por', 'Goalkeeper'), performance: null },
      { player: player('baja', 'Defender', 'Left'), performance: null },
    ]));

    expect(grouped(rows, true).map((g) => [g.label, g.rows.map((r) => r.squadPlayerId)])).toEqual([
      ['Porteros', ['por']],
      ['Delanteros', ['del']],
      ['Sin posición', ['sin']],
      ['De baja', ['baja']],
    ]);
    expect(grouped(rows, false).map((g) => [g.key, g.rows.length])).toEqual([['all', 3], ['left', 1]]);
  });
});
