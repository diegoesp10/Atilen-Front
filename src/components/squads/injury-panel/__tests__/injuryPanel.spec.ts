import { describe, expect, it } from 'vitest';
import type { InjuryDto, InjuryHistoryEntryDto, InjuryProposalDto } from '@/types/api';
import { BUSY_TITLE, closeBlocked, daysBetween, forecastNote, formStartMinOf, proposalPreset, relapseBlocked, removeMessage, reopenBlocked } from '../injuryPanel';

const injury = (o: Partial<InjuryDto> = {}) => ({
  id: 'i1', squadPlayerId: 'p1', playerName: 'Pelayo', type: 'MuscleTear', typeLabel: 'Rotura', startedOn: '2099-11-01', returnedOn: null, active: true, daysOut: 10,
  initialExpectedDays: null, relapseOfInjuryId: null, continuesInjuryId: null, continuedOn: null, documents: [], ...o,
}) as unknown as InjuryDto;
const entry = (i: InjuryDto, o: Partial<InjuryHistoryEntryDto> = {}): InjuryHistoryEntryDto => ({ injury: i, squadId: 'sq', teamName: '', seasonLabel: '', otherSquad: false, ...o });
const proposal = (o: Partial<InjuryProposalDto> = {}) => ({
  id: 'pr', squadPlayerId: 'p2', playerName: 'Nel', matchId: 'm1', matchday: 12, matchDate: '2099-11-29', homeTeam: 'Vallobín', awayTeam: 'Llanera', minute: 37,
  excerpt: '', phrase: 'se retiró con molestias', sourceUrl: '', suggestedType: 'AnkleSprain', detectedAt: '2099-11-30T08:00:00Z', ...o,
}) as InjuryProposalDto;

describe('panel de lesiones: reglas sin estado', () => {
  it('cuenta los días y compara lo que tardó con lo previsto al dar el parte', () => {
    expect(daysBetween('2099-03-25', '2099-03-30')).toBe(5);
    expect(forecastNote(injury({ returnedOn: '2099-11-11', daysOut: 10, initialExpectedDays: 10 }))).toBe('previstos 10 al dar el parte: justo lo previsto');
    expect(forecastNote(injury({ returnedOn: '2099-11-11', daysOut: 12, initialExpectedDays: 10 }))).toBe('previstos 10 al dar el parte (2 más)');
    expect(forecastNote(injury({ daysOut: 12, initialExpectedDays: 10 }))).toBeNull();
  });

  it('no deja dar el alta antes del parte ni después de hoy', () => {
    const open = injury();
    expect(closeBlocked(open, '2099-11-05', '2099-11-10', false)).toBeUndefined();
    expect(closeBlocked(open, '2099-10-30', '2099-11-10', false)).toBe('El alta no puede ser anterior al parte');
    expect(closeBlocked(open, '2099-11-11', '2099-11-10', false)).toMatch(/^El alta no puede ser posterior a hoy/);
    expect(closeBlocked(open, '', '2099-11-10', false)).toBe('Pon el día del alta');
    expect(closeBlocked(open, '2099-11-05', '2099-11-10', true)).toBe(BUSY_TITLE);
  });

  it('con una lesión abierta no hay recaída ni se deshace el alta; con recaída, tampoco se deshace', () => {
    const healed = injury({ id: 'h', active: false, returnedOn: '2099-11-10' });
    const relapse = injury({ id: 'r', active: false, returnedOn: '2099-11-20', relapseOfInjuryId: 'h' });
    expect(reopenBlocked(healed, [entry(healed)], false)).toBeUndefined();
    expect(relapseBlocked(healed, [entry(healed), entry(injury({ id: 'o' }))], false)).toMatch(/^Ya tiene una lesión abierta/);
    expect(reopenBlocked(healed, [entry(healed), entry(relapse)], false)).toMatch(/^Tiene una recaída registrada/);
    expect(removeMessage(healed, [entry(healed), entry(relapse)])).toBe('Se registró por error y no quedará en el historial. Su recaída se queda como una lesión más.');
  });

  it('rellena el formulario con la crónica y limita el parte de la recaída al alta de la que viene', () => {
    const preset = proposalPreset(proposal({ matchDate: '2099-12-31' }), '2099-12-01');
    expect(preset).toMatchObject({ squadPlayerId: 'p2', type: 'AnkleSprain', startedOn: '2099-12-01', lockOccasion: true, lockPlayer: true });
    expect(preset.reason).toBe('Se retiró con molestias (crónica del J12, Vallobín – Llanera)');
    expect(proposalPreset(proposal({ phrase: 'x'.repeat(320) }), '2099-12-01').reason).toHaveLength(300);

    const healed = injury({ id: 'h', active: false, returnedOn: '2099-11-10' });
    const relapse = injury({ id: 'r', relapseOfInjuryId: 'h' });
    expect(formStartMinOf('relapse', healed, [])).toBe('2099-11-10');
    expect(formStartMinOf('edit', relapse, [entry(healed), entry(relapse)])).toBe('2099-11-10');
    expect(formStartMinOf('new', null, [])).toBeUndefined();
  });
});
