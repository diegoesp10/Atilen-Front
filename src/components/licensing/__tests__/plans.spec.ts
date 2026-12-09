import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatPrice } from '@/utils/format';
import { catalog, license, teamSpace } from '../subscription/__tests__/fixtures';
import { addOnProration, billedTeamsOf, chargeNotice, currentAddOns, renewalAddOns, storagePacksNeeded, subscriptionLabel, subscriptionPrice } from '../plans';

// Una licencia mensual pagada hasta el 8 de enero: el periodo va del 8 de diciembre al 8 de enero (31 días).
const paid = license({ status: 'Active', contracted: true, autoRenew: true, interval: 'Monthly', paidUntil: '2027-01-08', renewsOn: '2027-01-09' });

describe('precios de la licencia de club', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('suma el club, cada equipo, cada técnico y cada ampliación', () => {
    expect(subscriptionPrice(catalog, 'Monthly')).toBe(4900);
    expect(subscriptionPrice(catalog, 'Monthly', { teams: 3, staffSeats: 2, storagePacks: 1 })).toBe(4900 + 3 * 200 + 2 * 900 + 150);
    expect(subscriptionPrice(catalog, 'Yearly', { teams: 1 })).toBe(49000 + 2000);
  });

  it('el primer equipo va con la licencia de club: solo se pagan aparte los demás', () => {
    expect([0, 1, 2, 5].map((teams) => billedTeamsOf({ includedTeams: 1 }, teams))).toEqual([0, 0, 1, 4]);
  });

  it('nombra lo contratado: los equipos primero', () => {
    expect(subscriptionLabel({})).toBe('Solo club');
    expect(subscriptionLabel({ teams: 2, staffSeats: 1, storagePacks: 3 })).toBe('Club + 2 equipos más + 1 técnico + 3 ampliaciones de espacio');
  });

  it('lo de ahora y lo de la renovación: lo quitado deja de contar en la renovación', () => {
    const l = license({ staffSeats: 4, nextStaffSeats: 2, billedTeams: 3, nextBilledTeams: 2, storage: { ...license().storage, packs: 2, nextPacks: 1 } });
    expect(currentAddOns(l)).toEqual({ staffSeats: 4, teams: 3, storagePacks: 2 });
    expect(renewalAddOns(l)).toEqual({ staffSeats: 2, teams: 2, storagePacks: 1 });
  });

  it('lo añadido a mitad de periodo se cobra por los días que quedan, hoy incluido', () => {
    vi.setSystemTime(new Date('2026-12-24T10:00:00Z'));
    // Quedan 16 de 31 días: algo más de la mitad de 2,50 €.
    expect(addOnProration(paid, 1, 250)).toBe(Math.round((250 * 16) / 31));
    expect(addOnProration(paid, 2, 200)).toBe(Math.round((2 * 200 * 16) / 31));
  });

  it('en la prueba no se cobra nada al añadir', () => {
    vi.setSystemTime(new Date('2026-12-24T10:00:00Z'));
    expect(addOnProration(license({ contracted: true, interval: 'Monthly' }), 1, 250)).toBe(0);
    expect(addOnProration(paid, 0, 250)).toBe(0);
  });

  it('dice lo cobrado o que entra en el primer cobro', () => {
    expect(chargeNotice(paid, 129, 'EUR')).toBe(
      `Se han cobrado ${formatPrice(129)} con el método de pago guardado: la parte que queda hasta la renovación el ${formatDate('2027-01-09')}.`);
    const trial = license({ contracted: true, autoRenew: true, interval: 'Monthly', renewsOn: '2027-01-09' });
    expect(chargeNotice(trial, 0, 'EUR')).toBe(`Sin cobro hasta que acabe la prueba: entra en el primer cobro el ${formatDate('2027-01-09')}.`);
    expect(chargeNotice(paid, 0, 'EUR')).toBe('');
  });

  it('un equipo no puede bajar de las ampliaciones que necesitan sus vídeos', () => {
    const storage = { includedGb: 50, packGb: 50 };
    expect(storagePacksNeeded(teamSpace('a', 'A', 40e9), storage)).toBe(0);
    expect(storagePacksNeeded(teamSpace('a', 'A', 50e9), storage)).toBe(0);
    expect(storagePacksNeeded(teamSpace('a', 'A', 51e9, 1), storage)).toBe(1);
    expect(storagePacksNeeded(teamSpace('a', 'A', 120e9, 2), storage)).toBe(2);
  });
});
