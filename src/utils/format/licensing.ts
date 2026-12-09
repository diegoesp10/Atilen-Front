import type { BillingInterval, LicenseHolder, LicenseItem, LicenseStatus } from '@/types/api';
import type { Tone } from './tones';

// --- Licencias y cobro ---

export const licenseStatusLabels: Record<LicenseStatus, string> = {
  Trial: 'En prueba',
  Active: 'Vigente',
  Expired: 'Caducada',
};

export const licenseStatusTone: Record<LicenseStatus, Tone> = { Trial: 'blue', Active: 'green', Expired: 'red' };

export const licenseItemLabels: Record<LicenseItem, string> = {
  Club: 'Licencia de club',
  StaffSeat: 'Licencia de técnico',
  IndividualPlayer: 'Licencia de jugador sin club',
  IndividualCoach: 'Licencia de entrenador sin club',
  StoragePack: 'Ampliación del espacio de vídeo',
  Team: 'Equipo',
};

/** La licencia individual de cada tipo de cuenta (la de club se nombra por sus técnicos, con subscriptionLabel). */
export const individualLicenseLabels: Record<Exclude<LicenseHolder, 'Club'>, string> = {
  Player: 'Licencia de jugador',
  Coach: 'Licencia de entrenador',
};

export const billingIntervalLabels: Record<BillingInterval, string> = { Monthly: 'Mensual', Yearly: 'Anual' };

/** «/mes» o «/año» detrás de un precio. */
export const billingIntervalSuffix: Record<BillingInterval, string> = { Monthly: '/mes', Yearly: '/año' };

export const staffCountLabel = (count: number) => (count === 1 ? '1 técnico' : `${count} técnicos`);

export const storagePacksLabel = (count: number) => (count === 1 ? '1 ampliación de espacio' : `${count} ampliaciones de espacio`);

export const teamCountLabel = (count: number) => (count === 1 ? '1 equipo' : `${count} equipos`);
/** Los equipos que se pagan aparte de los que lleva la licencia de club. */
export const extraTeamsLabel = (count: number) => (count === 1 ? '1 equipo más' : `${count} equipos más`);
