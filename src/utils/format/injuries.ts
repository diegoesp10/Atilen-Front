import { formatDate } from './dates';
import type { InjuryDocumentKind } from '@/types/api';

// --- Lesiones ---

export const injuryDocumentKindLabels: Record<InjuryDocumentKind, string> = {
  Imaging: 'Radiografía o prueba de imagen',
  MedicalReport: 'Informe médico',
  Other: 'Otro documento',
};

/** «Lesionado · 12 días · hasta 30 nov 2026»: los días de baja reales contados desde el parte y la vuelta prevista. */
export function injuredLabel(injury: { daysOut?: number; expectedReturnOn: string | null }) {
  const parts = ['Lesionado'];
  if (injury.daysOut !== undefined) parts.push(injury.daysOut === 0 ? 'desde hoy' : injury.daysOut === 1 ? '1 día' : `${injury.daysOut} días`);
  if (injury.expectedReturnOn) parts.push(`hasta ${formatDate(injury.expectedReturnOn)}`);
  return parts.join(' · ');
}

/** El detalle de una lesión abierta para un title: tipo con dónde fue y motivo, día del parte y vuelta prevista. */
export function injuryTitle(injury: { typeLabel: string; location?: string | null; reason: string | null; startedOn: string; expectedReturnOn: string | null }) {
  const what = injury.location ? `${injury.typeLabel} (${injury.location.charAt(0).toLocaleLowerCase('es-ES')}${injury.location.slice(1)})` : injury.typeLabel;
  return [
    injury.reason ? `${what}: ${injury.reason}` : what,
    `parte del ${formatDate(injury.startedOn)}`,
    injury.expectedReturnOn ? `vuelta prevista el ${formatDate(injury.expectedReturnOn)}` : 'sin fecha de vuelta',
  ].join(' · ');
}
