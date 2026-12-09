import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { priceOf, subscriptionPrice, type LicenseAddOns } from '@/components/licensing/plans';
import type { BillingInterval, LicensingCatalogDto } from '@/types/api';
import { formatPrice } from '@/utils/format';

/**
 * Las cuentas de «Precios» con el catálogo que haya: los importes en su moneda y lo que cuesta la licencia con sus
 * añadidos, un equipo de más o una licencia de técnico. Sin catálogo, 0; sin facturación, la elegida.
 */
export function usePlanPricing(catalog: MaybeRefOrGetter<LicensingCatalogDto | null>, interval: MaybeRefOrGetter<BillingInterval>) {
  const currency = computed(() => toValue(catalog)?.currency ?? 'EUR');
  const money = (cents: number) => formatPrice(cents, currency.value);
  const total = (addOns: Partial<LicenseAddOns>, billing: BillingInterval = toValue(interval)) => {
    const c = toValue(catalog);
    return c ? subscriptionPrice(c, billing, addOns) : 0;
  };
  const teamPrice = (billing: BillingInterval = toValue(interval)) => {
    const c = toValue(catalog);
    return c ? priceOf(c.team, billing) : 0;
  };
  const seatPrice = (billing: BillingInterval = toValue(interval)) => {
    const c = toValue(catalog);
    return c ? priceOf(c.staffSeat, billing) : 0;
  };
  return { currency, money, total, teamPrice, seatPrice };
}
