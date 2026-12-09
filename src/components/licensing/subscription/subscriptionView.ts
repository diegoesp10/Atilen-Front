import type { ClubLicenseDto, IndividualLicenseDto, LicensedTeamDto, LicensingCatalogDto } from '@/types/api';
import type { CoachClubCoverDto, SubscriptionSeatDto } from '@/types/subscription';
import { billingIntervalLabels, billingIntervalSuffix, formatDate, formatPrice, formatStorage, staffCountLabel, storagePacksLabel, teamCountLabel } from '@/utils/format';
import { priceOf } from '../plans';

/**
 * Lo que enseña «Mi suscripción», calculado aparte de los componentes: el tiempo que queda de la licencia, lo que paga
 * (la de club, sus equipos, las de técnico y las ampliaciones de espacio) y quién ocupa cada licencia de técnico por equipo.
 */

export const daysLabel = (n: number) => (n === 1 ? '1 día' : `${n} días`);

/** Parte consumida del periodo en curso (la prueba o lo pagado), para la barra: nunca vacía del todo y llena si caducó. */
export function periodProgress(
  license: Pick<ClubLicenseDto, 'status' | 'daysLeft' | 'interval'>,
  catalog: Pick<LicensingCatalogDto, 'trialDays'>,
): number {
  if (license.status === 'Expired') return 100;
  const total = license.status === 'Trial' ? catalog.trialDays : license.interval === 'Yearly' ? 365 : 30;
  return Math.min(100, Math.max(4, Math.round((1 - license.daysLeft / total) * 100)));
}

/** «Prueba gratis hasta el…», «Pagado hasta el…» o «Caducó el…». */
export function validityLabel(license: Pick<ClubLicenseDto, 'status' | 'trialEndsOn' | 'validUntil'>): string {
  if (license.status === 'Expired') return `Caducó el ${formatDate(license.validUntil)}. Los datos se conservan.`;
  if (license.status === 'Trial') return `Prueba gratis hasta el ${formatDate(license.trialEndsOn)}`;
  return `Pagado hasta el ${formatDate(license.validUntil)}`;
}

export interface SubscriptionItem {
  key: 'club' | 'teams' | 'staff' | 'storage';
  icon: string;
  title: string;
  /** La cifra grande: cuántas, o cuánto espacio. */
  amount: string;
  detail: string;
  /** Lo que cuesta en cada periodo; null en la prueba o si no hay ninguna contratada. */
  price: string | null;
  /** Cambio pedido para la próxima renovación. */
  next: string | null;
}

/** «3 en uso · 1 libre»: las licencias de técnico que ocupan los nombramientos y las que quedan. */
const staffUseLabel = (license: Pick<ClubLicenseDto, 'staffLimit' | 'staffInUse'>) => {
  const free = Math.max(0, license.staffLimit - license.staffInUse);
  return `${license.staffInUse} en uso · ${free === 1 ? '1 libre' : `${free} libres`}`;
};

/**
 * Lo que da de sí la bolsa de licencias de técnico del club, que vale para todos sus equipos: en teoría, un entrenador por
 * equipo (Diego, 09-12-2026: «si tienes una licencia para 10 entrenadores, en teoría tienes 10 equipos»).
 */
export const theoreticalTeamsLabel = (staffLimit: number) =>
  staffLimit === 1 ? 'un equipo con su entrenador' : `${staffLimit} equipos con un entrenador cada uno`;

/**
 * Lo que paga el club, una fila por concepto: la de club, sus equipos (el primero va con ella y los demás aparte, cada uno
 * con su espacio), las de técnico (el total, con las que se usan) y el espacio de vídeo (lo de cada equipo más las
 * ampliaciones). Con la licencia contratada, lo que cuesta cada una en su periodo.
 */
export function clubSubscriptionItems(license: ClubLicenseDto, catalog: LicensingCatalogDto): SubscriptionItem[] {
  const interval = license.contracted ? license.interval : null;
  const money = (cents: number) => `${formatPrice(cents, catalog.currency)}${interval ? billingIntervalSuffix[interval] : ''}`;
  const each = (count: number, cents: number) => (count === 1 ? money(cents) : `${count} × ${money(cents)}`);
  const storage = license.storage;

  return [
    {
      key: 'club',
      icon: 'shield-halved',
      title: 'Licencia de club',
      amount: '1',
      detail: 'La cuenta del club, con todas sus herramientas',
      price: interval ? money(priceOf(catalog.club, interval)) : null,
      next: null,
    },
    {
      key: 'teams',
      icon: 'people-group',
      title: 'Equipos',
      amount: `${license.teams.length}`,
      detail: license.contracted
        ? `Cada uno con ${storage.includedGb} GB de vídeo; el primero va con la licencia y los demás, aparte`
        : `Cada uno con ${storage.includedGb} GB de vídeo; el primero va con la licencia y los demás se pagan aparte desde el primer cobro`,
      price: interval && license.billedTeams > 0 ? each(license.billedTeams, priceOf(catalog.team, interval)) : null,
      next: license.nextBilledTeams !== null ? `En la renovación pasa a ${teamCountLabel(license.nextBilledTeams + catalog.includedTeams)}` : null,
    },
    {
      key: 'staff',
      icon: 'user-group',
      title: 'Licencias de técnico',
      // El total de la licencia, para todos los equipos; lo que se usa, debajo.
      amount: String(license.staffLimit),
      detail: license.contracted ? staffUseLabel(license) : `Las de la prueba · ${staffUseLabel(license)}`,
      price: interval && license.staffSeats > 0 ? each(license.staffSeats, priceOf(catalog.staffSeat, interval)) : null,
      next: license.nextStaffSeats !== null ? `En la renovación pasa a ${staffCountLabel(license.nextStaffSeats)}` : null,
    },
    {
      key: 'storage',
      icon: 'hard-drive',
      title: 'Espacio de vídeo',
      amount: formatStorage(storage.limitBytes),
      detail: `${storage.includedGb} GB por equipo${storage.packs > 0 && license.contracted ? ` + ${storagePacksLabel(storage.packs)} de ${storage.packGb} GB` : ''}`,
      price: interval && storage.packs > 0 ? each(storage.packs, priceOf(catalog.storagePack, interval)) : null,
      next: storage.nextPacks !== null ? `En la renovación pasa a ${storage.nextPacks === 0 ? 'ninguna ampliación' : storagePacksLabel(storage.nextPacks)}` : null,
    },
  ];
}

export interface TeamSeats {
  team: LicensedTeamDto;
  seats: SubscriptionSeatDto[];
}

/** Cada equipo que cubre la licencia, en su orden (el primer equipo, luego los filiales), con quién ocupa sus plazas. */
export const seatsByTeam = (teams: readonly LicensedTeamDto[], seats: readonly SubscriptionSeatDto[]): TeamSeats[] =>
  teams.map((team) => ({ team, seats: seats.filter((seat) => seat.teamId === team.teamId) }));

/** Hasta cuándo tiene acceso el técnico por la licencia de un club: si se renueva sola, no hay fecha que vigilar. */
export function coverAccessLabel(cover: Pick<CoachClubCoverDto, 'status' | 'renews' | 'validUntil' | 'daysLeft'>): string {
  if (cover.status === 'Expired') return `Caducó el ${formatDate(cover.validUntil)}: hasta que el club la renueve no se abren los datos de tus equipos.`;
  if (cover.renews) return 'Se renueva sola: tu acceso sigue sin fecha de fin.';
  const kind = cover.status === 'Trial' ? 'la prueba del club' : 'lo pagado por el club';
  return `Hasta el ${formatDate(cover.validUntil)} (${daysLabel(cover.daysLeft)}), el final de ${kind}.`;
}

/** En qué punto está la licencia individual del técnico: la prueba, la renovación con su precio, cancelada o caducada. */
export function individualLicenseLine(
  license: Pick<IndividualLicenseDto, 'status' | 'contracted' | 'autoRenew' | 'renewsOn' | 'renewalPriceCents' | 'interval' | 'nextInterval' | 'validUntil' | 'daysLeft'>,
  currency: string,
): string {
  if (license.status === 'Expired') return `Caducó el ${formatDate(license.validUntil)}. Lo que tenías se conserva: vuelve en cuanto la contrates.`;
  if (!license.contracted) return `Prueba gratis hasta el ${formatDate(license.validUntil)} (${daysLabel(license.daysLeft)}).`;
  if (license.autoRenew && license.renewsOn) {
    const change = license.nextInterval && license.nextInterval !== license.interval ? ` (pasa a ${billingIntervalLabels[license.nextInterval].toLowerCase()})` : '';
    return `${billingIntervalLabels[license.interval!]} · se renueva el ${formatDate(license.renewsOn)} por ${formatPrice(license.renewalPriceCents ?? 0, currency)}${change}.`;
  }
  return `Renovación cancelada: la tienes hasta el ${formatDate(license.validUntil)}.`;
}
