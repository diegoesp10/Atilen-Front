import { confirmDialog } from '@/composables/useConfirm';
import type { ClubLicenseDto, LicensingCatalogDto } from '@/types/api';
import { billingIntervalSuffix, formatDate, formatPrice, storagePacksLabel } from '@/utils/format';
import { addOnProration, priceOf, renewalAddOns, subscriptionPrice } from './plans';

/**
 * Lo que supone vincular o quitar un equipo del club: la licencia de club lleva uno y cada uno de más se paga aparte (desde
 * el 09-12-2026). Como el club siempre conserva al menos uno, el que se vincula o se quita es siempre de los de más. Con
 * un periodo pagado, el equipo nuevo se cobra al momento, la parte que queda hasta la renovación; en la prueba entra en el
 * primer cobro; sin contratar, solo se apunta. El quitado sigue pagado hasta la renovación y desde entonces deja de pagarse,
 * con sus ampliaciones de espacio. Con la renovación cancelada no se añaden equipos (la API lo rechaza): se dice antes.
 */

/** Por qué no se puede vincular un equipo ahora, o null si se puede. */
export const addTeamBlocked = (license: ClubLicenseDto) =>
  license.contracted && !license.autoRenew && license.status !== 'Expired'
    ? 'Con la renovación cancelada no se pueden añadir equipos: reactiva la renovación de la licencia y vuelve a intentarlo.'
    : null;

const renewalInterval = (license: ClubLicenseDto) => license.nextInterval ?? license.interval ?? 'Monthly';
const renewing = (license: ClubLicenseDto) => license.contracted && license.autoRenew && license.status !== 'Expired';

/** Pide confirmar la vinculación de un equipo con lo que cuesta y lo que se cobra hoy. */
export function confirmAddTeam(license: ClubLicenseDto, catalog: LicensingCatalogDto, teamName: string): Promise<boolean> {
  const interval = renewalInterval(license);
  const money = (cents: number) => formatPrice(cents, catalog.currency);
  const each = `${money(priceOf(catalog.team, interval))}${billingIntervalSuffix[interval]}`;
  let message: string;
  if (!renewing(license)) {
    message = license.status === 'Expired'
      ? `${teamName} entra en la licencia del club. Cada equipo más del que lleva la licencia se paga aparte (${each}) desde que la renueves.`
      : `${teamName} entra en la licencia del club. Cada equipo más del que lleva la licencia se paga aparte (${each}) desde que la contrates; durante la prueba no se cobra nada.`;
  } else {
    const renewal = license.renewsOn ? formatDate(license.renewsOn) : '';
    const addOns = renewalAddOns(license);
    const next = `${money(subscriptionPrice(catalog, interval, { ...addOns, teams: addOns.teams + 1 }))}${billingIntervalSuffix[interval]}`;
    message = license.paidUntil
      ? `${teamName} entra desde ya (${each}). Hoy se cobran unos ${money(addOnProration(license, 1, priceOf(catalog.team, license.interval!)))} con el método de pago guardado, la parte de lo que queda hasta el ${renewal}; desde la renovación pagarás ${next}.`
      : `${teamName} entra desde ya (${each}), sin cobro hasta que acabe la prueba: el primer cobro, el ${renewal}, será de ${next}.`;
  }
  return confirmDialog({ title: `Añadir ${teamName}`, message, confirmLabel: 'Añadir a la licencia' });
}

/** Pide confirmar que se quita un equipo: deja de pagarse (con sus ampliaciones) en la renovación. */
export function confirmRemoveTeam(license: ClubLicenseDto | null, catalog: LicensingCatalogDto | null, teamId: string, teamName: string): Promise<boolean> {
  const base = `${teamName} dejará de estar cubierto por la licencia del club y de aparecer en tu club. Los nombramientos ya emitidos no cambian.`;
  let billing = '';
  if (license && catalog && renewing(license)) {
    const interval = renewalInterval(license);
    const packs = license.storage.teams.find((t) => t.teamId === teamId)?.packs ?? 0;
    const addOns = renewalAddOns(license);
    const next = subscriptionPrice(catalog, interval, { ...addOns, teams: Math.max(0, addOns.teams - 1), storagePacks: Math.max(0, addOns.storagePacks - packs) });
    const price = `${formatPrice(next, catalog.currency)}${billingIntervalSuffix[interval]}`;
    const renewal = license.renewsOn ? formatDate(license.renewsOn) : '';
    const withPacks = packs === 1 ? ', con su ampliación de espacio,' : packs > 1 ? `, con sus ${storagePacksLabel(packs)},` : '';
    billing = license.paidUntil
      ? ` Ya está pagado hasta la renovación del ${renewal}; desde entonces deja de pagarse${withPacks} y pagarás ${price}.`
      : ` El primer cobro, el ${renewal}, será de ${price}.`;
  }
  return confirmDialog({ title: `Quitar ${teamName}`, message: `${base}${billing}`, confirmLabel: 'Quitar', danger: true });
}
