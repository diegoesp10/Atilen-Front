// --- Cifras y dinero ---

export const formatNumber = (value: number | null | undefined, digits = 2) =>
  value === null || value === undefined ? '—' : value.toLocaleString('es-ES', { maximumFractionDigits: digits });

/** Siempre con esos decimales y con coma: «1,50». Para cifras que se comparan en columna. */
export const formatDecimal = (value: number, digits: number) =>
  value.toLocaleString('es-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatPct = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${formatNumber(value, 0)}%`;

/** "5,00 €" a partir de céntimos. */
export const formatMoney = (cents: number, currency = 'EUR') =>
  (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });

/** Precio para mostrar: sin decimales cuando son cero ("99 €", "9,90 €"). */
export const formatPrice = (cents: number, currency = 'EUR') =>
  (cents / 100).toLocaleString('es-ES', { style: 'currency', currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2 });
