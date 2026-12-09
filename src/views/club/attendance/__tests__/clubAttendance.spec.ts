import { describe, expect, it } from 'vitest';
import type { MatchAttendanceDto } from '@/types/attendance';
import { defaultMatch, heroStateOf, lineAmount, lineInvalid, parseCount, withoutFigures, type TicketLine } from '../clubAttendance';

const match = (o: Partial<MatchAttendanceDto> & { status?: string; kickoffAt?: string } = {}) => {
  const { status = 'Scheduled', kickoffAt = '2026-12-13T15:00:00Z', ...rest } = o;
  return {
    matchId: 'm', started: false, isToday: false, isOpen: false, recorded: false,
    match: { status, kickoffAt },
    ...rest,
  } as unknown as MatchAttendanceDto;
};
const line = (o: Partial<TicketLine> = {}): TicketLine => ({ key: 0, id: null, name: 'General', price: '5', sold: '10', ...o });

describe('taquilla del club: cuentas sin estado', () => {
  it('lee los números enteros con puntos de miles y rechaza lo mal escrito o demasiado grande', () => {
    expect(parseCount('')).toBeNull();
    expect(parseCount(' 1.250 ')).toBe(1250);
    expect(parseCount('12a')).toBeUndefined();
    expect(parseCount('100001')).toBeUndefined();
  });

  it('calcula lo de cada línea y marca lo que falta o sobra', () => {
    expect(lineAmount(line())).toBe(5000);
    expect(lineAmount(line({ sold: '' }))).toBe(0);
    expect(lineAmount(line({ price: 'x' }))).toBeNull();
    expect(lineInvalid(line({ name: '', price: '3' }))).toEqual({ name: true, price: false, sold: false });
    expect(lineInvalid(line({ sold: '1,5' })).sold).toBe(true);
  });

  it('dice en qué está el partido elegido y por qué no tiene cifras', () => {
    expect(heroStateOf(null)).toBeNull();
    expect(heroStateOf(match({ isOpen: true }))).toBe('open');
    expect(heroStateOf(match({ status: 'Postponed' }))).toBe('off');
    expect(heroStateOf(match({ isToday: true, recorded: true }))).toBe('closedToday');
    expect(heroStateOf(match())).toBe('upcoming');
    expect(heroStateOf(match({ started: true }))).toBe('pending');
    expect(withoutFigures(match({ status: 'Cancelled' }))).toBe('Partido cancelado');
    expect(withoutFigures(match({ started: true }))).toBe('Sin apuntar');
  });

  it('sin elegir, enseña la taquilla abierta, si no la de hoy, si no la próxima', () => {
    const later = match({ matchId: 'later', kickoffAt: '2026-12-20T15:00:00Z' });
    const next = match({ matchId: 'next', kickoffAt: '2026-12-13T15:00:00Z' });
    const played = match({ matchId: 'played', started: true, recorded: true });
    expect(defaultMatch([played, later, next])?.matchId).toBe('next');
    expect(defaultMatch([played, later, match({ matchId: 'today', isToday: true })])?.matchId).toBe('today');
    expect(defaultMatch([later, match({ matchId: 'open', isOpen: true, started: true })])?.matchId).toBe('open');
    expect(defaultMatch([])).toBeNull();
  });
});
