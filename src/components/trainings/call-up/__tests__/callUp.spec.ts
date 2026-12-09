import { describe, expect, it } from 'vitest';
import { match } from '@/test/factories';
import type { CallUpEntryDto, MatchCallUpDto } from '@/types/api';
import { blockedTitle, closedCallUpText, delivery, filterChoicesOf, filterOptionsOf, positionGroupsOf, selectable, sizeValid, squadWarnings } from '../callUp';

const entry = (o: Partial<CallUpEntryDto> = {}): CallUpEntryDto => ({
  id: 'e', squadPlayerId: 'p', playerName: 'Aldo', shirtNumber: null, linked: true, called: false, response: 'Pending', respondedAt: null,
  sentAt: null, seenAt: null, injured: false, injury: null, suspended: false, suspension: null, cycleYellows: 0, warned: false, ...o,
});
const callUp = (o: Partial<MatchCallUpDto> = {}) => ({ id: null, canEdit: true, closed: false, entries: [], match: match(), ...o }) as unknown as MatchCallUpDto;

describe('convocatoria: reglas sin estado', () => {
  it('no se convoca a lesionados, sancionados ni a los de baja, y el número va de 7 a 30', () => {
    const suspended = entry({ suspended: true, suspension: { cause: 'YellowCards', reason: '5.ª amarilla en la jornada 7', fromMatchId: 'm', fromMatchday: 7, matches: 1, nth: 1 } });

    expect(selectable(entry())).toBe(true);
    expect(selectable(entry({ injured: true }))).toBe(false);
    expect(selectable(entry({ left: true }))).toBe(false);
    expect(blockedTitle(suspended)).toBe('Sancionado para este partido (5.ª amarilla en la jornada 7): no puede ir convocado');
    expect(blockedTitle(entry())).toBeUndefined();
    expect([sizeValid(null), sizeValid(6), sizeValid(7), sizeValid(30), sizeValid(16.5)]).toEqual([false, false, true, true, false]);
  });

  it('explica por qué ya no hay convocatoria según el partido y quién mira', () => {
    expect(closedCallUpText(null)).toBe('');
    expect(closedCallUpText(callUp({ match: match({ status: 'Cancelled' }) }))).toBe('No hay convocatoria que hacer.');
    expect(closedCallUpText(callUp({ id: 'cu' }))).toContain('se quedó en borrador');
    expect(closedCallUpText(callUp({ canEdit: false }))).toBe('El cuerpo técnico no envió convocatoria en la app para este partido.');
  });

  it('cuenta los filtros y no deja elegir uno vacío salvo el que ya está puesto', () => {
    const entries = [
      entry({ squadPlayerId: 'a', called: true, response: 'Confirmed', sentAt: 'x', seenAt: 'y' }),
      entry({ squadPlayerId: 'b', called: true, sentAt: 'x' }),
      entry({ squadPlayerId: 'c', response: 'Acknowledged' }),
    ];
    const options = filterOptionsOf(entries);

    expect(options.map((o) => o.count)).toEqual([3, 1, 2, 1]);
    expect(entries.map(delivery)).toEqual(['seen', 'sent', 'none']);
    const none = filterOptionsOf([entry()]);
    expect(filterChoicesOf(none, 'all').find((c) => c.value === 'seen')).toMatchObject({ disabled: true, title: 'Todavía no la ha abierto nadie' });
    expect(filterChoicesOf(none, 'seen').find((c) => c.value === 'seen')?.disabled).toBe(false);
  });

  it('agrupa por posición en el orden del campo y avisa de convocados que no pueden ir y de apercibidos', () => {
    const gk = entry({ squadPlayerId: 'gk' });
    const fw = entry({ squadPlayerId: 'fw', called: true, injured: true });
    const none = entry({ squadPlayerId: 'x', called: true, suspended: true, warned: true });
    const groups = positionGroupsOf([none, fw, gk], { gk: 'Goalkeeper', fw: 'Forward' }, (list) => list.filter((e) => e.called).length);

    expect(groups.map((g) => [g.key, g.short, g.entries.length, g.called])).toEqual([['Goalkeeper', 'POR', 1, 0], ['Forward', 'DEL', 1, 1], ['none', 'S/P', 1, 1]]);
    const warnings = squadWarnings(callUp({ entries: [gk, fw, none] }));
    expect([warnings.calledInjured, warnings.calledSuspended, warnings.suspendedCount, warnings.warned]).toEqual([[fw], [none], 1, [none]]);
    expect(squadWarnings(callUp({ closed: true, entries: [none] })).warned).toEqual([]);
  });
});
