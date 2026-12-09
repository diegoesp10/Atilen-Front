import { describe, expect, it } from 'vitest';
import type { TrainingAttendanceDto, TrainingItemInput, TrainingSessionDto, TrialPlayerDto } from '@/types/api';
import { detailsOf, detailsRequest, itemsProblemOf, maybeInjuredHere, statusOptionsOf, trialCandidatesOf } from '../trainingSession';

const session = (o: Partial<TrainingSessionDto> = {}) => ({
  id: 's1', kind: 'Season', title: 'Táctico', startsAt: '2099-12-10T19:00:00+01:00', durationMinutes: 90, location: null, notes: null, plannedMinutes: 60,
  started: false, finished: false, items: [], attendance: [], ...o,
}) as unknown as TrainingSessionDto;
const item = (o: Partial<TrainingItemInput> = {}): TrainingItemInput => ({ exerciseId: null, name: 'Rondo', type: 'Technical', durationMinutes: 30, notes: null, positions: [], ...o });
const trial = (o: Partial<TrialPlayerDto> = {}): TrialPlayerDto => ({
  id: 't1', fullName: 'Rubén', notes: null, createdAt: '2099-11-01T10:00:00Z', sessions: 0, attended: 0, promotedSquadPlayerId: null, promotedAt: null, ...o,
});

describe('sesión de entrenamiento: reglas sin estado', () => {
  it('edita los datos en hora de España y, con ejercicios guardados, guarda lo que suman', () => {
    const draft = detailsOf(session({ location: 'Campo 2' }));

    expect(draft).toMatchObject({ date: '2099-12-10', time: '19:00', durationMinutes: 90, location: 'Campo 2', notes: '' });
    expect(detailsRequest({ ...draft, title: '  ', durationMinutes: 75 }, session(), [], true)).toMatchObject({ title: null, durationMinutes: 60, location: 'Campo 2' });
    expect(detailsRequest({ ...draft, durationMinutes: 75 }, session(), [], false).durationMinutes).toBe(75);
  });

  it('no deja guardar ejercicios sin descripción ni con una duración total fuera de lo permitido', () => {
    expect(itemsProblemOf([item(), item({ name: ' ' }), item({ name: '' })], null)).toBe('Los ejercicios 2, 3 no tienen descripción.');
    expect(itemsProblemOf([item({ durationMinutes: 10 })], null)).toContain('suman 10 min');
    expect(itemsProblemOf([item()], null)).toBeNull();
    expect(itemsProblemOf([], null)).toBeNull();
  });

  it('las respuestas que caben antes, durante y después de la sesión', () => {
    expect(statusOptionsOf(session()).map((o) => o.value)).toEqual(['Expected', 'WillMiss']);
    expect(statusOptionsOf(session({ started: true })).map((o) => o.value)).toEqual(['Expected', 'WillMiss', 'Attended', 'Missed']);
    expect(statusOptionsOf(session({ started: true, finished: true })).map((o) => o.value)).toEqual(['Attended', 'Missed']);
  });

  it('a prueba se apunta a quien sigue sin ficha y no está ya en la sesión; un parte de ese día pudo ser aquí', () => {
    const inSession = session({ attendance: [{ trialPlayerId: 't2' }] as TrainingAttendanceDto[] });
    const candidates = trialCandidatesOf([trial(), trial({ id: 't2' }), trial({ id: 't3', promotedSquadPlayerId: 'p' }), trial({ id: 't4', sessions: 1 })], inSession);

    expect(candidates.map((c) => [c.value, c.hint])).toEqual([['t1', 'Sin sesiones todavía'], ['t4', '1 sesión']]);
    const hurt = (o: Record<string, unknown>) => ({ injured: true, injury: { startedOn: '2099-12-10', occasion: null, ...o } }) as unknown as TrainingAttendanceDto;
    expect(maybeInjuredHere(hurt({}), '2099-12-10')).toBe(true);
    expect(maybeInjuredHere(hurt({ startedOn: '2099-12-09' }), '2099-12-10')).toBe(false);
    expect(maybeInjuredHere(hurt({ occasion: { kind: 'Match' } }), '2099-12-10')).toBe(false);
    expect(maybeInjuredHere(undefined, '2099-12-10')).toBe(false);
  });
});
