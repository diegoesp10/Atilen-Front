import { describe, expect, it } from 'vitest';
import type { SubscriptionSeatDto } from '@/types/subscription';
import { formatDate, formatPrice } from '@/utils/format';
import { clubSubscriptionItems, coverAccessLabel, individualLicenseLine, periodProgress, seatsByTeam, theoreticalTeamsLabel } from '../subscriptionView';
import { catalog, license, team, teamSpace } from './fixtures';

const seat = (teamId: string, coachName: string): SubscriptionSeatDto => ({
  appointmentId: coachName, teamId, teamName: teamId, coachName, coachId: null, role: 'HeadCoach', status: 'Pending',
  validFrom: '2026-08-01', validUntil: '2027-06-30',
});

describe('«Mi suscripción»', () => {
  it('en la prueba enseña lo que incluye, sin precios', () => {
    const items = clubSubscriptionItems(license(), catalog);

    expect(items.map((i) => [i.title, i.amount, i.detail, i.price])).toEqual([
      ['Licencia de club', '1', 'La cuenta del club, con todas sus herramientas', null],
      ['Equipos', '2', 'Cada uno con 50 GB de vídeo; el primero va con la licencia y los demás se pagan aparte desde el primer cobro', null],
      ['Licencias de técnico', '3', 'Las de la prueba · 2 en uso · 1 libre', null],
      ['Espacio de vídeo', '100 GB', '50 GB por equipo', null],
    ]);
  });

  it('contratada, cada concepto con lo que cuesta en su periodo y los cambios para la renovación', () => {
    const items = clubSubscriptionItems(license({
      status: 'Active', contracted: true, interval: 'Yearly', autoRenew: true, staffSeats: 4, staffLimit: 4, staffInUse: 3, nextStaffSeats: 3,
      teams: [team('a', 'CD Vallobín'), team('b', 'CD Vallobín B')], billedTeams: 1,
      storage: {
        includedGb: 50, packGb: 50, packs: 2, nextPacks: 1, limitBytes: 150e9, usedBytes: 60e9, freeBytes: 90e9, full: false,
        teams: [teamSpace('a', 'CD Vallobín', 60e9, 2)],
      },
    }), catalog);

    const [club, teams, staff, storage] = items;
    expect(club).toMatchObject({ detail: 'La cuenta del club, con todas sus herramientas', price: `${formatPrice(49000)}/año` });
    // Dos equipos: solo se paga el de más.
    expect(teams).toMatchObject({ amount: '2', detail: 'Cada uno con 50 GB de vídeo; el primero va con la licencia y los demás, aparte', price: `${formatPrice(2000)}/año`, next: null });
    expect(staff).toMatchObject({ amount: '4', detail: '3 en uso · 1 libre', price: `4 × ${formatPrice(9000)}/año`, next: 'En la renovación pasa a 3 técnicos' });
    expect(storage).toMatchObject({
      amount: '150 GB', detail: '50 GB por equipo + 2 ampliaciones de espacio de 50 GB', price: `2 × ${formatPrice(1500)}/año`,
      next: 'En la renovación pasa a 1 ampliación de espacio',
    });
  });

  it('un equipo quitado sigue pagado hasta la renovación y lo dice', () => {
    // De tres equipos (dos de más) a dos: el quitado se paga hasta la renovación.
    const [, teams] = clubSubscriptionItems(license({
      status: 'Active', contracted: true, interval: 'Monthly', autoRenew: true, paidUntil: '2027-01-08', billedTeams: 2, nextBilledTeams: 1,
      teams: [team('a', 'CD Vallobín'), team('b', 'CD Vallobín B')],
    }), catalog);

    expect(teams).toMatchObject({ amount: '2', price: `2 × ${formatPrice(200)}/mes`, next: 'En la renovación pasa a 2 equipos' });
  });

  it('con un solo equipo no se paga ninguno aparte', () => {
    const [, teams] = clubSubscriptionItems(license({
      status: 'Active', contracted: true, interval: 'Monthly', autoRenew: true, paidUntil: '2027-01-08', billedTeams: 0, teams: [team('a', 'CD Vallobín')],
    }), catalog);

    expect(teams).toMatchObject({ amount: '1', price: null, next: null });
  });

  it('la barra del periodo nunca sale vacía y se llena al caducar', () => {
    expect(periodProgress({ status: 'Trial', daysLeft: 30, interval: null }, catalog)).toBe(4);
    expect(periodProgress({ status: 'Active', daysLeft: 15, interval: 'Monthly' }, catalog)).toBe(50);
    expect(periodProgress({ status: 'Expired', daysLeft: 0, interval: 'Yearly' }, catalog)).toBe(100);
  });

  it('agrupa quién ocupa cada licencia de técnico por equipo, en el orden de la licencia', () => {
    const groups = seatsByTeam(license().teams, [seat('b', 'Nel'), seat('a', 'Abel'), seat('a', 'Pelayo')]);

    expect(groups.map((g) => [g.team.teamName, g.seats.map((s) => s.coachName)])).toEqual([
      ['CD Vallobín', ['Abel', 'Pelayo']],
      ['CD Vallobín B', ['Nel']],
    ]);
  });

  it('al técnico le dice hasta cuándo tiene acceso por la licencia de su club', () => {
    expect(coverAccessLabel({ status: 'Active', renews: true, validUntil: '2027-01-08', daysLeft: 30 })).toContain('Se renueva sola');
    expect(coverAccessLabel({ status: 'Trial', renews: false, validUntil: '2027-01-08', daysLeft: 1 })).toBe(
      `Hasta el ${formatDate('2027-01-08')} (1 día), el final de la prueba del club.`);
    expect(coverAccessLabel({ status: 'Expired', renews: false, validUntil: '2026-11-30', daysLeft: 0 })).toContain(`Caducó el ${formatDate('2026-11-30')}`);
  });

  it('de la licencia individual del técnico dice en qué punto está', () => {
    const base = {
      status: 'Active' as const, contracted: true, autoRenew: true, renewsOn: '2027-01-08', renewalPriceCents: 9900,
      interval: 'Yearly' as const, nextInterval: null, validUntil: '2027-01-08', daysLeft: 30,
    };

    expect(individualLicenseLine(base, 'EUR')).toBe(`Anual · se renueva el ${formatDate('2027-01-08')} por ${formatPrice(9900)}.`);
    expect(individualLicenseLine({ ...base, nextInterval: 'Monthly' }, 'EUR')).toContain('(pasa a mensual)');
    expect(individualLicenseLine({ ...base, autoRenew: false, renewsOn: null }, 'EUR')).toBe(`Renovación cancelada: la tienes hasta el ${formatDate('2027-01-08')}.`);
    expect(individualLicenseLine({ ...base, status: 'Trial', contracted: false, interval: null, daysLeft: 1 }, 'EUR')).toBe(
      `Prueba gratis hasta el ${formatDate('2027-01-08')} (1 día).`);
    expect(individualLicenseLine({ ...base, status: 'Expired' }, 'EUR')).toContain(`Caducó el ${formatDate('2027-01-08')}`);
  });

  it('las licencias de técnico, en equipos: en teoría, un entrenador por equipo', () => {
    expect(theoreticalTeamsLabel(1)).toBe('un equipo con su entrenador');
    expect(theoreticalTeamsLabel(10)).toBe('10 equipos con un entrenador cada uno');
  });
});
