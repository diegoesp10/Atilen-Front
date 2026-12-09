import { describe, expect, it } from 'vitest';
import { groupAppointmentsByTeam } from '@/components/clubs/appointmentGroups';
import { clubTeam } from '@/test/factories';
import type { AppointmentDto, AppointmentStatus } from '@/types/api';

// Nombramientos por equipo (09-12-2026): el cuerpo técnico de cada equipo del club bajo su equipo, listo para cuando
// haya categorías inferiores.

const first = clubTeam({ teamId: 'primero', teamName: 'CD Vallobín', competitionName: 'Tercera RFEF', seasonLabel: '2026-27' });
const youth = clubTeam({ teamId: 'juvenil', teamName: 'CD Vallobín Juvenil', competitionName: 'Liga Nacional Juvenil', seasonLabel: '2026-27' });
const cadet = clubTeam({ teamId: 'cadete', teamName: 'CD Vallobín Cadete', competitionName: null, seasonId: null, seasonLabel: null });

const appointment = (id: string, teamId: string, status: AppointmentStatus, teamName = 'Equipo'): AppointmentDto => ({
  id,
  teamId,
  teamName,
  seasonId: 'season-2026',
  seasonLabel: '2026-27',
  coachName: `Técnico ${id}`,
  email: null,
  role: 'HeadCoach',
  accessCode: status === 'Pending' ? 'ABC123' : null,
  status,
  coachId: null,
  coachDisplayName: null,
  redeemedAt: null,
  validFrom: '2026-07-01',
  validUntil: '2027-06-30',
  createdAt: '2026-07-01T10:00:00Z',
});

describe('nombramientos por equipo', () => {
  it('cada equipo del club con su cuerpo técnico, en el orden de los equipos y sin cambiar el de la tabla', () => {
    const rows = [
      appointment('a', 'juvenil', 'Active'),
      appointment('b', 'primero', 'Pending'),
      appointment('c', 'juvenil', 'Expired'),
      appointment('d', 'primero', 'Active'),
    ];

    const groups = groupAppointmentsByTeam(rows, [first, youth]);

    expect(groups.map((g) => g.teamId)).toEqual(['primero', 'juvenil']);
    expect(groups[0]!.rows.map((r) => r.id)).toEqual(['b', 'd']);
    expect(groups[1]!.rows.map((r) => r.id)).toEqual(['a', 'c']);
    expect(groups[0]).toMatchObject({ teamName: 'CD Vallobín', subtitle: 'Tercera RFEF · 2026-27', active: 1, pending: 1, former: false, canAppoint: true });
    expect(groups[1]).toMatchObject({ active: 1, pending: 0 });
  });

  it('salen también los equipos sin nadie, para nombrarlo; sin temporada en curso no se puede', () => {
    const groups = groupAppointmentsByTeam([], [first, cadet]);

    expect(groups.map((g) => [g.teamId, g.rows.length, g.canAppoint])).toEqual([
      ['primero', 0, true],
      ['cadete', 0, false],
    ]);
    expect(groups[1]!.subtitle).toBeNull();
  });

  it('los de un equipo que ya no es del club quedan al final, por nombre, como historial', () => {
    const rows = [
      appointment('x', 'viejo-b', 'Revoked', 'Zarabanda CF'),
      appointment('y', 'primero', 'Active'),
      appointment('z', 'viejo-a', 'Expired', 'Atlético Pumarín'),
    ];

    const groups = groupAppointmentsByTeam(rows, [first]);

    expect(groups.map((g) => [g.teamName, g.former])).toEqual([
      ['CD Vallobín', false],
      ['Atlético Pumarín', true],
      ['Zarabanda CF', true],
    ]);
    expect(groups[1]).toMatchObject({ canAppoint: false, crestUrl: null, subtitle: null });
  });
});
