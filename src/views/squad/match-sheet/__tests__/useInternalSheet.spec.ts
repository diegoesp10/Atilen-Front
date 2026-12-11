import { effectScope, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { coachAccount, performance } from '@/test/factories';
import type { MatchSheetDto, MatchSheetEntryDto, MatchSheetEntryInput, PerformanceStats, SquadPlayerDto } from '@/types/api';
import { onPlayedChange } from '../sheetRows';
import { useInternalSheet } from '../useInternalSheet';

const ids = { squadId: 'squad-1', matchId: 'match-1' };
const DRAFT = 'tt.sheet.draft.squad-1.match-1';

const statsOf = (source: PerformanceStats): PerformanceStats => ({
  started: source.started, minutesPlayed: source.minutesPlayed, goals: source.goals, assists: source.assists, shots: source.shots,
  shotsOnTarget: source.shotsOnTarget, keyPasses: source.keyPasses, tackles: source.tackles, interceptions: source.interceptions,
  saves: source.saves, yellowCards: source.yellowCards, redCard: source.redCard, notes: source.notes, fouls: source.fouls,
  ballLosses: source.ballLosses, recoveries: source.recoveries, passesCompleted: source.passesCompleted,
  passesAttempted: source.passesAttempted, clearances: source.clearances,
});
const player = (id: string): SquadPlayerDto => ({
  id, fullName: id, position: 'Forward', shirtNumber: null, source: 'Manual', linked: false, linkedPlayerName: null, status: 'Active', injury: null, inviteCode: null, photoUrl: null,
});

/**
 * El acta en la API: cada línea con su versión, que sube al guardarla; con baseVersion distinta de la de ahora y otros
 * datos, 409 como la API. Cada test puede guardar «desde otro móvil» con `others`.
 */
function server(lines: Record<string, number | null>) {
  const state = new Map(Object.entries(lines).map(([id, goals]) => [id, { line: goals === null ? null : statsOf(performance({ goals })), revision: goals === null ? 0 : 1 }]));
  const version = (id: string) => (state.get(id)!.line === null ? '0' : `${id}.${state.get(id)!.revision}`);
  const sheet = (): MatchSheetDto => ({
    canEdit: true,
    hasCallUp: false,
    officialSheet: null,
    entries: [...state.keys()].map((id): MatchSheetEntryDto => {
      const line = state.get(id)!.line;
      return { player: player(id), performance: line && performance({ ...line, squadPlayerId: id }), version: version(id) };
    }),
  }) as unknown as MatchSheetDto;
  const write = (entry: MatchSheetEntryInput) => {
    const current = state.get(entry.squadPlayerId)!;
    state.set(entry.squadPlayerId, { line: entry.played ? statsOf(entry) : null, revision: current.revision + 1 });
  };
  const differs = (entry: MatchSheetEntryInput) => {
    const line = state.get(entry.squadPlayerId)!.line;
    return entry.played ? line?.goals !== entry.goals : line !== null;
  };
  return {
    sheet,
    others: (id: string, goals: number | null) => write({ ...statsOf(performance({ goals: goals ?? 0 })), squadPlayerId: id, played: goals !== null }),
    get: vi.spyOn(api.squads, 'sheet').mockImplementation(async () => sheet()),
    record: vi.spyOn(api.squads, 'recordSheet').mockImplementation(async (_s, _m, entries) => {
      if (entries.some((e) => e.baseVersion !== version(e.squadPlayerId) && differs(e)))
        throw new ApiError(409, { status: 409, title: 'Conflicto', detail: 'Mientras tanto se ha guardado otra versión', code: 'sheet.changed_meanwhile' });
      entries.forEach(write);
      return sheet();
    }),
  };
}

let scope = effectScope();
function mount(initial: MatchSheetDto) {
  scope = effectScope();
  const data = shallowRef<MatchSheetDto | null>(initial);
  return { data, sheet: scope.run(() => useInternalSheet(ids, data))! };
}
const row = (sheet: ReturnType<typeof mount>['sheet'], id: string) => sheet.rows.value.find((r) => r.squadPlayerId === id)!;
const offline = () => new ApiError(0, { title: 'Sin conexión', detail: 'No hemos podido conectar con Atilen.' });

beforeEach(() => {
  vi.useFakeTimers();
  useAuthStore().setAccount(coachAccount());
});

afterEach(() => {
  scope.stop();
  vi.useRealTimers();
});

describe('acta interna: guardar sin pisar a nadie', () => {
  it('solo manda las líneas cambiadas, cada una con la versión sobre la que se escribió', async () => {
    const api = server({ ana: 1, bea: 0, eva: null });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    row(sheet, 'eva').played = true;
    onPlayedChange(row(sheet, 'eva'));

    await sheet.save();

    expect(api.record.mock.calls[0][2].map((e) => [e.squadPlayerId, e.baseVersion])).toEqual([['ana', 'ana.1'], ['eva', '0']]);
    expect(sheet.saved.value).toBe(true);
    expect(sheet.unsaved.value).toBe(false);
    expect(row(sheet, 'ana').version).toBe('ana.2');
  });

  it('si otro guardó otra línea mientras tanto, se guarda lo mío sin preguntar y se ve lo suyo', async () => {
    const api = server({ ana: 1, bea: 0 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    api.others('bea', 5);

    // La API comprueba solo las líneas que llegan: aquí, con la de bea en la versión vieja, se simula que choca.
    api.record.mockRejectedValueOnce(new ApiError(409, { status: 409, title: 'Conflicto', code: 'common.concurrent_change' }));
    await sheet.save();

    expect(api.get).toHaveBeenCalledOnce();
    expect(api.record).toHaveBeenCalledTimes(2);
    expect(sheet.conflicts.value).toEqual([]);
    expect([row(sheet, 'ana').goals, row(sheet, 'bea').goals]).toEqual([2, 5]);
    expect(sheet.saved.value).toBe(true);
  });

  it('si otro guardó la misma línea con otros datos, se enseñan las dos y se elige', async () => {
    const api = server({ ana: 1, bea: 0 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    row(sheet, 'bea').goals = 1;
    api.others('ana', 3);

    await sheet.save();

    expect(api.record).toHaveBeenCalledOnce();
    expect(sheet.conflicts.value.map((c) => [c.row.squadPlayerId, c.fields])).toEqual([['ana', [{ field: 'goals', label: 'Goles', mine: '2', theirs: '3' }]]]);
    expect(row(sheet, 'bea').goals).toBe(1);

    sheet.keepMine('ana');
    await sheet.save();

    expect(api.record.mock.calls[1][2].map((e) => [e.squadPlayerId, e.goals, e.baseVersion])).toEqual([['ana', 2, 'ana.2'], ['bea', 1, 'bea.1']]);
    expect(sheet.conflicts.value).toEqual([]);
  });

  it('«Usar lo guardado» descarta lo de este móvil en esa línea', async () => {
    const api = server({ ana: 1 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    api.others('ana', 3);
    await sheet.save();

    sheet.takeSaved('ana');

    expect(sheet.conflicts.value).toEqual([]);
    expect(sheet.unsaved.value).toBe(false);
    expect(row(sheet, 'ana').goals).toBe(3);
  });

  it('lo que se escribe mientras se envía no se pierde ni choca consigo mismo', async () => {
    const api = server({ ana: 1 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    const saving = sheet.save();
    row(sheet, 'ana').goals = 4;
    await saving;

    expect(row(sheet, 'ana').goals).toBe(4);
    expect(row(sheet, 'ana').version).toBe('ana.2');
    expect(sheet.conflicts.value).toEqual([]);
    expect(sheet.unsaved.value).toBe(true);
  });
});

describe('acta interna: borrador en el móvil y envío sin cobertura', () => {
  it('lo escrito se guarda en el navegador y vuelve al abrir el acta, con aviso', async () => {
    const api = server({ ana: 1 });
    const first = mount(api.sheet());
    row(first.sheet, 'ana').goals = 2;
    await vi.advanceTimersByTimeAsync(0);
    scope.stop();

    expect(JSON.parse(localStorage.getItem(DRAFT)!)).toMatchObject({ pending: false, lines: [{ base: 'ana.1', entry: { squadPlayerId: 'ana', goals: 2 } }] });

    const again = mount(api.sheet());

    expect(row(again.sheet, 'ana').goals).toBe(2);
    expect(again.sheet.recoveredAt.value).not.toBeNull();
    expect(again.sheet.unsaved.value).toBe(true);
  });

  it('el borrador es de la cuenta que lo escribió y se borra al deshacer los cambios', async () => {
    const api = server({ ana: 1 });
    const first = mount(api.sheet());
    row(first.sheet, 'ana').goals = 2;
    await vi.advanceTimersByTimeAsync(0);
    scope.stop();

    useAuthStore().setAccount(coachAccount());
    const other = mount(api.sheet());
    expect(row(other.sheet, 'ana').goals).toBe(1);
    scope.stop();

    localStorage.setItem(DRAFT, JSON.stringify({ ...JSON.parse(localStorage.getItem(DRAFT)!), owner: useAuthStore().account!.coach!.id }));
    const mine = mount(api.sheet());
    mine.sheet.reset();
    await vi.advanceTimersByTimeAsync(0);

    expect(row(mine.sheet, 'ana').goals).toBe(1);
    expect(localStorage.getItem(DRAFT)).toBeNull();
  });

  it('sin cobertura se queda pendiente, se reintenta solo y al llegar se borra el borrador', async () => {
    const api = server({ ana: 1 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    api.record.mockRejectedValueOnce(offline()).mockRejectedValueOnce(offline());

    await sheet.save();
    expect([sheet.pending.value, sheet.offline.value]).toEqual([true, true]);
    expect(JSON.parse(localStorage.getItem(DRAFT)!).pending).toBe(true);

    await vi.advanceTimersByTimeAsync(2_000);
    expect(api.record).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(4_000);

    expect(api.record).toHaveBeenCalledTimes(3);
    expect(sheet.pending.value).toBe(false);
    expect(sheet.saved.value).toBe(true);
    expect(localStorage.getItem(DRAFT)).toBeNull();
  });

  it('lo pendiente sale al volver la conexión y, si se cerró la página, al volver a abrirla', async () => {
    const api = server({ ana: 1 });
    const first = mount(api.sheet());
    row(first.sheet, 'ana').goals = 2;
    api.record.mockRejectedValueOnce(offline());
    await first.sheet.save();
    scope.stop();

    const again = mount(api.sheet());
    await vi.advanceTimersByTimeAsync(0);

    expect(api.record).toHaveBeenCalledTimes(2);
    expect(again.sheet.pending.value).toBe(false);

    row(again.sheet, 'ana').goals = 3;
    api.record.mockRejectedValueOnce(offline());
    await again.sheet.save();
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);

    expect(api.record).toHaveBeenCalledTimes(4);
    expect(again.sheet.pending.value).toBe(false);
  });

  it('un error que no es de conexión no se reintenta y se dice de quién es', async () => {
    const api = server({ ana: 1 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').shots = 1;
    row(sheet, 'ana').shotsOnTarget = 2;
    api.record.mockRejectedValueOnce(new ApiError(400, { status: 400, title: 'Datos no válidos', errors: { 'entries[0].shotsOnTarget': ['No puede haber más tiros a puerta que tiros.'] } }));

    await sheet.save();
    await vi.advanceTimersByTimeAsync(30_000);

    expect(api.record).toHaveBeenCalledOnce();
    expect(sheet.pending.value).toBe(false);
    expect(sheet.lineErrors.value).toEqual(['ana: No puede haber más tiros a puerta que tiros.']);
  });
});

describe('acta interna: se abre a la hora del partido', () => {
  const KICKOFF = '2026-12-13T16:30:00Z';

  it('antes del partido no se escribe; se abre sola a su hora, sin recargar ni preguntar al servidor', async () => {
    vi.setSystemTime(new Date('2026-12-13T16:00:00Z'));
    const api = server({ ana: null });
    const { sheet } = mount({ ...api.sheet(), canEdit: false, opensAt: KICKOFF });

    expect(sheet.canEdit.value).toBe(false);
    expect(sheet.opensAt.value).toBe(KICKOFF);
    await sheet.save();
    expect(api.record).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(30 * 60_000);

    expect(sheet.canEdit.value).toBe(true);
    expect(sheet.opensAt.value).toBeNull();
    row(sheet, 'ana').played = true;
    onPlayedChange(row(sheet, 'ana'));
    row(sheet, 'ana').goals = 1;
    await sheet.save();
    expect(api.record).toHaveBeenCalledOnce();
    expect(api.get).not.toHaveBeenCalled();
  });

  it('si para el servidor aún no es la hora (el reloj del móvil va por delante), se reintenta en un rato', async () => {
    const api = server({ ana: 1 });
    const { sheet } = mount(api.sheet());
    row(sheet, 'ana').goals = 2;
    api.record.mockRejectedValueOnce(new ApiError(400, {
      status: 400, title: 'No se puede', detail: 'El partido todavía no ha empezado: el acta interna se abre a su hora de inicio.', code: 'sheet.match_not_started',
    }));

    await sheet.save();
    expect([sheet.pending.value, sheet.saveError.value]).toEqual([true, null]);

    await vi.advanceTimersByTimeAsync(30_000);

    expect(api.record).toHaveBeenCalledTimes(2);
    expect(sheet.pending.value).toBe(false);
    expect(row(sheet, 'ana').goals).toBe(2);
  });
});
