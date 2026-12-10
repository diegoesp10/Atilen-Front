import type { AuditAction, AuditActionOptionDto, AuditActorKind } from '@/types/api';
import type { Tone } from '@/utils/format';

/** Textos y colores del «Registro de actividad» del administrador, sin estado. */

export const AUDIT_PAGE_SIZE = 50;

export const actorKindOptions: { value: AuditActorKind; label: string }[] = [
  { value: 'Admin', label: 'Administración' },
  { value: 'Club', label: 'Club' },
  { value: 'Coach', label: 'Técnico' },
  { value: 'Player', label: 'Jugador' },
  { value: 'System', label: 'Plataforma' },
];

// En rojo, lo que salió mal o no tiene vuelta atrás; el resto, por su grupo.
const alarming: ReadonlySet<AuditAction> = new Set(['AdminSignInFailed', 'LicensePaymentFailed', 'AccountDeleted']);

export function auditTone(action: AuditAction): Tone {
  if (alarming.has(action)) return 'red';
  if (action.startsWith('License')) return 'green';
  if (action.startsWith('Pass') && !action.startsWith('Password')) return 'amber';
  if (action.startsWith('Payout')) return 'amber';
  if (action.startsWith('Password') || action.startsWith('Data') || action.startsWith('Deletion')) return 'blue';
  return 'slate';
}

/** Las acciones agrupadas como las da la API (Administración, Cuentas, Licencias…), para un desplegable con grupos. */
export function groupedActions(actions: AuditActionOptionDto[]) {
  const groups = new Map<string, AuditActionOptionDto[]>();
  for (const action of actions) groups.set(action.group, [...(groups.get(action.group) ?? []), action]);
  return [...groups].map(([label, options]) => ({ label, options }));
}

export const pageCount = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize));
