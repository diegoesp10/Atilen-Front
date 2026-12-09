import type { LocationQuery } from 'vue-router';
import type { ClubPassRequestDto, MatchPassPriceDto } from '@/types/api';
import { centsToEuros, eurosToCents } from '@/components/passes/passes';

/** Pestañas, formularios y cuentas de «Pases del club», sin estado. */

export type ClubPassesTab = 'solicitudes' | 'generados' | 'generar' | 'precios' | 'ventas' | 'cobros';
export const clubPassesTabs: { id: ClubPassesTab; label: string; short?: string }[] = [
  { id: 'solicitudes', label: 'Solicitudes' },
  { id: 'generados', label: 'Generados' },
  { id: 'generar', label: 'Generar un pase', short: 'Generar' },
  { id: 'precios', label: 'Precios' },
  { id: 'ventas', label: 'Ventas' },
  { id: 'cobros', label: 'Cobros' },
];
export const clubPassesTabOf = (query: LocationQuery): ClubPassesTab => clubPassesTabs.find((t) => t.id === query.tab)?.id ?? 'solicitudes';

// --- Solicitudes ---
export interface ApproveForm { sheet: boolean; video: boolean; download: boolean; price: string; touched: boolean }

export const suggestedFor = (r: ClubPassRequestDto, sheet: boolean, video: boolean) =>
  (sheet ? r.sheetPriceCents : 0) + (video ? r.videoPriceCents : 0);

/** El precio no se entiende o, sin la cuenta de cobro activa (`freeOnly`), no es 0. */
export function approvePriceInvalid(price: string, freeOnly: string | null) {
  const cents = eurosToCents(price);
  return cents === null || (!!freeOnly && cents > 0);
}

// --- Ventas ---
export type SaleSortKey = 'date' | 'match' | 'buyer' | 'amount' | 'club' | 'platform';

// --- Precios ---
export interface PriceDraft { sheet: string; video: string }

export const rowKey = (m: MatchPassPriceDto) => `${m.squadId}:${m.matchId}`;

/** Lo que se escribe en la casilla de un precio propio (vacía si usa el general). */
export const priceDraft = (cents: number | null) => (cents === null ? '' : centsToEuros(cents));

export const draftOf = (m: MatchPassPriceDto): PriceDraft => ({ sheet: priceDraft(m.sheetPriceCents), video: priceDraft(m.videoPriceCents) });

// Vacío = el precio general del club.
export const optionalCents = (text: string) => (text.trim() === '' ? null : eurosToCents(text));

// Sin la cuenta de cobro activa, ningún precio puede pasar de 0 (los que ya hubiera se pueden dejar o poner a 0).
export const charged = (text: string, freeOnly: string | null) => !!freeOnly && (eurosToCents(text) ?? 0) > 0;

export const draftBlocked = (d: PriceDraft | undefined, freeOnly: string | null) => !!d && (charged(d.sheet, freeOnly) || charged(d.video, freeOnly));

export const draftInvalid = (d: PriceDraft | undefined, freeOnly: string | null) =>
  !d || (d.sheet.trim() !== '' && eurosToCents(d.sheet) === null) || (d.video.trim() !== '' && eurosToCents(d.video) === null) || draftBlocked(d, freeOnly);

export const draftChanged = (d: PriceDraft | undefined, m: MatchPassPriceDto) =>
  !!d && (optionalCents(d.sheet) !== m.sheetPriceCents || optionalCents(d.video) !== m.videoPriceCents);
