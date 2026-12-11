import type { ClubInvitationStatus } from '@/types/api';

/** Textos, colores y orden de los estados de una invitación de club, y el enlace de alta que se comparte. */
export const invitationStatusLabels: Record<ClubInvitationStatus, string> = { available: 'Disponible', used: 'Usada', expired: 'Caducada', revoked: 'Anulada' };
export const invitationStatusTone: Record<ClubInvitationStatus, 'green' | 'blue' | 'slate' | 'red'> = { available: 'green', used: 'blue', expired: 'slate', revoked: 'red' };
export const invitationStatusOrder: Record<ClubInvitationStatus, number> = { available: 0, used: 1, expired: 2, revoked: 3 };

/** /registro?beta=CODIGO: abre el alta de club con el código puesto y el club fijado. */
export const invitationLink = (code: string) => `${window.location.origin}/registro?beta=${code}`;

/** Copia el enlace de alta; false si el navegador no deja usar el portapapeles (el código se ve igualmente). */
export async function copyInvitationLink(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(invitationLink(code));
    return true;
  } catch {
    return false;
  }
}
