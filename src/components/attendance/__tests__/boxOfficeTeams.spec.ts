import { describe, expect, it } from 'vitest';
import { ALL_TEAMS_QUERY, initialTeam, teamBoxOffice, teamOptions, teamStatus } from '@/components/attendance/boxOfficeTeams';
import { attendanceTeam, match, matchAttendance } from '@/test/factories';

const first = attendanceTeam({ teamName: 'CD Vallobín', competitionName: 'Regional Preferente' });
const filial = attendanceTeam({ teamName: 'CD Vallobín B', shortName: 'VAL B', competitionName: null });

const played = (teamId: string, overrides = {}) => matchAttendance({ teamId, ...overrides });
const upcoming = (teamId: string) =>
  matchAttendance({ teamId, match: match({ kickoffAt: '2027-01-10T16:00:00Z' }), started: false, recorded: false, canRecord: false, spectators: null, ticketsSold: 0, revenueCents: 0 });

describe('equipos de la taquilla', () => {
  it('cuenta los partidos en casa de un equipo: por jugar, sin apuntar y apuntados', () => {
    const box = teamBoxOffice([played(first.teamId), played(first.teamId, { recorded: false, spectators: null }), upcoming(first.teamId)]);

    expect(box).toEqual({ home: 3, upcoming: 1, pending: 1, recorded: 1, open: false, today: false });
  });

  it('un aplazado no cuenta como pendiente de apuntar', () => {
    const postponed = played(first.teamId, { recorded: false, match: match({ status: 'Postponed' }) });

    expect(teamBoxOffice([postponed]).pending).toBe(0);
  });

  it('la pastilla dice lo más urgente: abierta, luego hoy en casa, luego los que faltan por apuntar', () => {
    const base = { home: 4, upcoming: 1, pending: 2, recorded: 1, open: false, today: false };

    expect(teamStatus({ ...base, open: true, today: true })).toEqual({ label: 'Abierta', tone: 'green', live: true });
    expect(teamStatus({ ...base, today: true })).toEqual({ label: 'Hoy en casa', tone: 'blue' });
    expect(teamStatus(base)).toEqual({ label: '2 sin apuntar', tone: 'amber' });
    expect(teamStatus({ ...base, pending: 0 })).toBeNull();
  });

  it('con un solo equipo no ofrece «Todo el club»', () => {
    const options = teamOptions([first], [], '2026-27');

    expect(options).toHaveLength(1);
    expect(options[0]).toMatchObject({ id: first.teamId, name: 'CD Vallobín', caption: 'Regional Preferente · Temporada 2026-27' });
  });

  it('con varios, «Todo el club» primero y cada equipo con su liga (o sin ella) y su estado', () => {
    const options = teamOptions([first, filial], [played(filial.teamId, { recorded: false })], '2026-27');

    expect(options.map((o) => o.id)).toEqual([null, first.teamId, filial.teamId]);
    expect(options[0]).toMatchObject({ name: 'Todo el club', icon: 'layer-group', caption: '2 equipos · Temporada 2026-27' });
    expect(options[2]).toMatchObject({ caption: 'Sin liga esta temporada · Temporada 2026-27', status: { label: '1 sin apuntar' } });
    expect(options[1]!.status).toBeNull();
  });

  describe('el equipo con el que se abre', () => {
    const teams = [first, filial];

    it('el de la dirección, o todo el club con «todos»', () => {
      expect(initialTeam(teams, [], { team: filial.teamId })).toBe(filial.teamId);
      expect(initialTeam(teams, [], { team: ALL_TEAMS_QUERY })).toBe('');
    });

    it('«todos» con un solo equipo es ese equipo', () => {
      expect(initialTeam([first], [], { team: ALL_TEAMS_QUERY })).toBe(first.teamId);
    });

    it('el del partido que llega en la dirección (al volver de la taquilla en directo)', () => {
      const game = played(filial.teamId);

      expect(initialTeam(teams, [game], { match: game.matchId })).toBe(filial.teamId);
    });

    it('el que tiene la taquilla abierta y, si no, el primero', () => {
      expect(initialTeam(teams, [played(filial.teamId, { isOpen: true })])).toBe(filial.teamId);
      expect(initialTeam(teams, [played(filial.teamId)], { team: 'otro-equipo' })).toBe(first.teamId);
    });

    it('sin equipos, ninguno', () => {
      expect(initialTeam([], [])).toBe('');
    });
  });
});
