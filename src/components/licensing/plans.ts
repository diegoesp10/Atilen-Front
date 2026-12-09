import type { BillingInterval, ClubLicenseDto, ClubStorageDto, LicenseHolder, LicensePriceDto, LicensingCatalogDto, TeamStorageDto } from '@/types/api';
import { extraTeamsLabel, formatDate, formatPrice, individualLicenseLabels, staffCountLabel, storagePacksLabel } from '@/utils/format';

/**
 * Textos y cálculos de las licencias. La licencia de club es la cuenta del club con sus herramientas: gestiona taquilla,
 * pases y nombramientos y consulta sus plantillas, que lleva su cuerpo técnico (desde el 30-11-2026). Aparte van cada
 * equipo (del primer equipo a la cantera, desde el 09-12-2026), las licencias de técnico (una bolsa del club que reparte
 * entre sus equipos) y las ampliaciones del espacio de vídeo, que es de cada equipo. Los precios vienen de la API. Con un
 * periodo pagado, lo que se añade se cobra al momento, la parte que queda hasta la renovación.
 */
export const clubFeatures = [
  'Todos los equipos del club, del primer equipo a la cantera, cada uno con su espacio de vídeo',
  'Taquilla de los partidos en casa, en directo desde el móvil y con enlace para la puerta: asistentes, entradas y recaudación, para exportar',
  'Agenda de todo el club: entrenamientos y partidos de todos los equipos en un calendario',
  'Pases por partido para quien no es de la plantilla',
  'El club lo consulta todo: agenda, convocatorias, actas internas, lesiones y vídeos',
  'Previa de cada partido y comparador de jugadores',
  'Plantilla entera, sin límite de jugadores, con cuentas para ellos',
  'Acta en papel para imprimir',
];

/** La línea de las jugadas destacadas de la licencia de club, con las que cubre ahora a cada jugador. */
export const clubHighlightsFeature = (catalog: Pick<LicensingCatalogDto, 'highlightsPerPlayer'>) =>
  `Jugadas destacadas en vídeo: ${catalog.highlightsPerPlayer} por jugador a la vez y las que guarde el cuerpo técnico`;

export const staffFeatures = [
  'Llevan la plantilla: fichas, agenda, entrenamientos, convocatorias, actas internas, lesiones y vídeos',
  'Cada técnico con su propia cuenta y su acceso',
  'Para cualquier equipo del club: la bolsa se reparte como quieras',
  'Entrenador, segundo, delegado, fisio, analista…',
  'Añade técnicos cuando quieras: se cobra al momento solo la parte que queda del periodo',
];

/** Lo que paga aparte la licencia de club: técnicos, equipos de más del que lleva y ampliaciones del espacio de vídeo. */
export interface LicenseAddOns {
  staffSeats: number;
  /** Los equipos que se pagan aparte (billedTeamsOf), no todos los del club. */
  teams: number;
  storagePacks: number;
}

/** Lo que paga en el periodo en curso. */
export const currentAddOns = (license: ClubLicenseDto): LicenseAddOns => ({
  staffSeats: license.staffSeats,
  teams: license.billedTeams,
  storagePacks: license.storage.packs,
});

/** Lo que pagará desde la próxima renovación: lo quitado ya no cuenta. */
export const renewalAddOns = (license: ClubLicenseDto): LicenseAddOns => ({
  staffSeats: license.nextStaffSeats ?? license.staffSeats,
  teams: license.nextBilledTeams ?? license.billedTeams,
  storagePacks: license.storage.nextPacks ?? license.storage.packs,
});

/** Equipos que se pagan aparte: los del club menos los que lleva la licencia (el primero), como los cuenta la API. */
export const billedTeamsOf = (catalog: Pick<LicensingCatalogDto, 'includedTeams'>, clubTeams: number) =>
  Math.max(0, clubTeams - catalog.includedTeams);

export const priceOf = (price: LicensePriceDto, interval: BillingInterval) =>
  interval === 'Yearly' ? price.yearlyPriceCents : price.monthlyPriceCents;

/** Lo que cuesta cada periodo: la licencia de club más sus equipos de más, sus técnicos y sus ampliaciones de espacio. */
export const subscriptionPrice = (catalog: LicensingCatalogDto, interval: BillingInterval, addOns: Partial<LicenseAddOns> = {}) =>
  priceOf(catalog.club, interval)
  + (addOns.teams ?? 0) * priceOf(catalog.team, interval)
  + (addOns.staffSeats ?? 0) * priceOf(catalog.staffSeat, interval)
  + (addOns.storagePacks ?? 0) * priceOf(catalog.storagePack, interval);

/** Meses que regala el pago anual frente a pagar doce mensualidades (redondeado). */
export const freeMonths = (price: LicensePriceDto) =>
  price.monthlyPriceCents > 0 ? Math.round((price.monthlyPriceCents * 12 - price.yearlyPriceCents) / price.monthlyPriceCents) : 0;

/** «Solo club», «Club + 2 equipos más» o «Club + 2 equipos más + 3 técnicos + 1 ampliación de espacio». */
export const subscriptionLabel = ({ staffSeats = 0, teams = 0, storagePacks = 0 }: Partial<LicenseAddOns>) => {
  const parts = [
    teams > 0 ? extraTeamsLabel(teams) : null,
    staffSeats > 0 ? staffCountLabel(staffSeats) : null,
    storagePacks > 0 ? storagePacksLabel(storagePacks) : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? `Club + ${parts.join(' + ')}` : 'Solo club';
};

/** GB de vídeo de un equipo con unas ampliaciones: los que incluye cada equipo más los de cada ampliación. */
export const storageGb = (catalog: Pick<LicensingCatalogDto, 'includedStorageGb' | 'storagePackGb'>, storagePacks: number) =>
  catalog.includedStorageGb + storagePacks * catalog.storagePackGb;

/**
 * Nivel de aviso del espacio de vídeo, el mismo que usa la API para avisar al club en la campanita: 95 o 80 si los vídeos
 * han pasado de ese porcentaje del espacio, 0 si no.
 */
export const storageLevel = (storage: Pick<ClubStorageDto, 'usedBytes' | 'limitBytes'>): 0 | 80 | 95 => {
  if (storage.limitBytes <= 0) return storage.usedBytes > 0 ? 95 : 0;
  const percent = (storage.usedBytes * 100) / storage.limitBytes;
  return percent >= 95 ? 95 : percent >= 80 ? 80 : 0;
};

/**
 * Ampliaciones que necesita un equipo para que quepan los vídeos que ya tiene: no se puede bajar de ahí sin borrar alguno.
 */
export const storagePacksNeeded = (team: Pick<TeamStorageDto, 'usedBytes'>, storage: Pick<ClubStorageDto, 'includedGb' | 'packGb'>) =>
  Math.max(0, Math.ceil((team.usedBytes - storage.includedGb * 1e9) / (storage.packGb * 1e9)));

/** Qué se paga: la de club con lo que lleva aparte, o la individual de un jugador o un entrenador. */
export const planLabel = (holder: LicenseHolder, addOns: Partial<LicenseAddOns>) =>
  holder === 'Club' ? subscriptionLabel(addOns) : individualLicenseLabels[holder];

/** Suscripción en marcha: se renueva sola y el club tiene acceso. */
export const isSubscribed = (license: ClubLicenseDto) => license.autoRenew && license.contracted && license.status !== 'Expired';

/** Mientras queda prueba o periodo pagado, contratar no cobra nada hoy: el primer cobro llega al día siguiente. */
export const firstChargeOn = (license: Pick<ClubLicenseDto, 'status' | 'validUntil'>) => {
  if (license.status === 'Expired') return new Date().toISOString().slice(0, 10);
  const next = new Date(`${license.validUntil}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
};

/**
 * Parte proporcional de lo que se añade a mitad de periodo (técnicos, equipos o ampliaciones de espacio) hasta el final del
 * periodo pagado, contando hoy (la misma cuenta que hace la API). Durante la prueba no se cobra nada: entra en el primer cobro.
 */
export const addOnProration = (license: ClubLicenseDto, added: number, unitPriceCents: number) => {
  if (added <= 0 || !license.paidUntil || !license.interval) return 0;
  const day = 86_400_000;
  const paid = Date.parse(`${license.paidUntil}T00:00:00Z`);
  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  if (paid < today) return 0;
  const start = new Date(paid);
  start.setUTCMonth(start.getUTCMonth() - (license.interval === 'Yearly' ? 12 : 1));
  const periodDays = Math.round((paid - start.getTime()) / day);
  const remaining = Math.min(Math.round((paid - today) / day) + 1, periodDays);
  return Math.round((added * unitPriceCents * remaining) / periodDays);
};

/**
 * Lo que se dice tras añadir algo a la licencia: lo que se ha cobrado al momento (la parte que queda hasta la renovación)
 * o, en la prueba, que entra en el primer cobro.
 */
export const chargeNotice = (license: ClubLicenseDto, chargedCents: number, currency: string) => {
  const renewal = license.renewsOn ? ` el ${formatDate(license.renewsOn)}` : '';
  if (chargedCents > 0)
    return `Se han cobrado ${formatPrice(chargedCents, currency)} con el método de pago guardado: la parte que queda hasta la renovación${renewal}.`;
  return license.contracted && !license.paidUntil ? `Sin cobro hasta que acabe la prueba: entra en el primer cobro${renewal}.` : '';
};
