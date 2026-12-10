import { describe, expect, it } from 'vitest';
import type { MatchSheetDto, MatchSheetEntryDto, SquadPlayerDto } from '@/types/api';
import { performance } from '@/test/factories';
import { conflictsOf, localLines, withLocal } from '../sheetMerge';
import { fromSheet, toEntry, type Row } from '../sheetRows';

const player = (id: string): SquadPlayerDto => ({
  id, fullName: id, position: 'Forward', shirtNumber: null, source: 'Manual', linked: false, linkedPlayerName: null, status: 'Active', injury: null, inviteCode: null, photoUrl: null,
});
const entry = (id: string, goals: number | null, version = `${id}.1`): MatchSheetEntryDto => ({
  player: player(id),
  performance: goals === null ? null : performance({ squadPlayerId: id, goals }),
  version: goals === null ? '0' : version,
});
const rowsOf = (...entries: MatchSheetEntryDto[]) => fromSheet({ entries } as unknown as MatchSheetDto);
const byPlayer = (rows: Row[]) => new Map(rows.map((r) => [r.squadPlayerId, r]));

describe('acta interna: lo cambiado en el móvil frente a lo guardado', () => {
  it('solo cuenta como cambio lo distinto de lo guardado, con la versión sobre la que se escribió', () => {
    const saved = rowsOf(entry('ana', 1), entry('bea', 0), entry('eva', null));
    const rows = saved.map((r) => ({ ...r }));
    rows[0].goals = 2;
    // Marcar y desmarcar «jugó» deja la línea como estaba: sin línea.
    rows[2].played = true;
    rows[2].minutesPlayed = 90;
    rows[2].played = false;

    expect(localLines(rows, byPlayer(saved))).toEqual([{ base: 'ana.1', entry: expect.objectContaining({ squadPlayerId: 'ana', goals: 2 }) }]);
  });

  it('lo cambiado se pone encima de lo que llega guardado, y lo que ya está guardado tal cual deja de ser un cambio', () => {
    const before = rowsOf(entry('ana', 1), entry('bea', 0));
    const rows = before.map((r) => ({ ...r }));
    rows[0].goals = 2;
    rows[1].goals = 3;
    const lines = localLines(rows, byPlayer(before));

    const after = withLocal(rowsOf(entry('ana', 1), entry('bea', 3, 'bea.2')), lines);

    expect(after.map((r) => [r.squadPlayerId, r.goals, r.version])).toEqual([['ana', 2, 'ana.1'], ['bea', 3, 'bea.2']]);
  });

  it('lo escrito mientras se enviaba sigue como cambio, sobre la versión que acaba de guardar este móvil', () => {
    const lines = [{ base: 'ana.1', entry: toEntry(rowsOf(entry('ana', 4))[0]) }];

    const [row] = withLocal(rowsOf(entry('ana', 2, 'ana.2')), lines, new Set(['ana']));

    expect([row.goals, row.version]).toEqual([4, 'ana.2']);
  });

  it('una línea que otro guardó mientras tanto y difiere de lo mío es un choque, con los datos que no coinciden', () => {
    const saved = rowsOf(entry('ana', 3, 'ana.2'), entry('bea', 0, 'bea.2'), entry('eva', 1));
    const rows = rowsOf(entry('ana', 2), entry('bea', 0), entry('eva', 1));
    rows[1].goals = 0;

    const conflicts = conflictsOf(rows, byPlayer(saved));

    expect(conflicts.map((c) => c.row.squadPlayerId)).toEqual(['ana']);
    expect(conflicts[0].fields).toEqual([{ field: 'goals', label: 'Goles', mine: '2', theirs: '3' }]);
  });

  it('si uno de los dos quitó la línea, el choque es solo si jugó', () => {
    const saved = rowsOf(entry('ana', null));
    const rows = rowsOf(entry('ana', 2));

    expect(conflictsOf(rows, byPlayer(saved))[0].fields).toEqual([{ field: 'played', label: 'Jugó', mine: 'Sí', theirs: 'No' }]);
  });
});
