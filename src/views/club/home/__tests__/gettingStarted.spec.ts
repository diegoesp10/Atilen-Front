import { describe, expect, it } from 'vitest';
import type { AppointmentDto, ClubDto } from '@/types/api';
import { clubTeam } from '@/test/factories';
import { gettingStartedSteps } from '../gettingStarted';

const club = (overrides: Partial<ClubDto> = {}): ClubDto => ({
  id: 'club-1',
  name: 'CD Vallobín',
  teams: [],
  appointments: [],
  availableFilials: [],
  verifiedAt: null,
  socialLinks: null,
  ...overrides,
});

const appointment = (redeemedAt: string | null) => ({ id: 'a-1', teamId: 't-1', redeemedAt }) as AppointmentDto;
const done = (value: ClubDto) => gettingStartedSteps(value).filter((s) => s.done).map((s) => s.key);

describe('primeros pasos del club', () => {
  it('recién dado de alta y sin verificar, no tiene nada hecho', () => {
    expect(done(club())).toEqual([]);
  });

  it('cada paso sale de lo que ya tiene el club', () => {
    const team = clubTeam({ squadId: null, activePlayers: 0, license: 'Trial' });
    expect(done(club({ verifiedAt: '2026-12-01T10:00:00Z', teams: [team] }))).toEqual(['verify', 'teams']);

    const withSquad = clubTeam({ activePlayers: 0, license: 'Trial' });
    expect(done(club({ teams: [withSquad], appointments: [appointment(null)] }))).toEqual(['teams', 'squad', 'appoint']);
    expect(done(club({ teams: [clubTeam({ license: 'Trial' })], appointments: [appointment('2026-12-02T09:00:00Z')] })))
      .toEqual(['teams', 'squad', 'appoint', 'redeem', 'players']);
  });

  it('la licencia cuenta contratada cuando cubre a todos sus equipos, y caducada pide renovarla', () => {
    const all = gettingStartedSteps(club({ verifiedAt: '2026-12-01T10:00:00Z', teams: [clubTeam()], appointments: [appointment('2026-12-02T09:00:00Z')] }));
    expect(all.every((s) => s.done)).toBe(true);

    const expired = gettingStartedSteps(club({ teams: [clubTeam({ license: 'Expired' })] })).find((s) => s.key === 'license')!;
    expect(expired).toMatchObject({ done: false, title: 'Renueva la licencia' });
  });
});
