import { http } from './http';
import type {
  BillingInterval,
  ClubLicenseChangeDto,
  ClubLicenseDto,
  IndividualLicenseDto,
  LicenseCheckoutDto,
  LicensingCatalogDto,
  LicensingStatusDto,
  SimulatedPaymentDto,
  SimulatedPaymentOutcome,
} from '@/types/api';
import type { MySubscriptionDto } from '@/types/subscription';

/** Licencia del club (primer equipo y filiales): estado de la cuenta, la licencia del club y pago (simulado de momento). */
export const licensingApi = {
  // La banda de la cabecera, el panel del club y la página de planes la piden a la vez: una sola petición cada medio minuto
  // (cualquier cambio de la licencia, como cualquier escritura, la vuelve a pedir).
  status: () => http<LicensingStatusDto>('/api/licensing/status', { silent: true, cacheMs: 30_000 }),
  club: () => http<ClubLicenseDto>('/api/licensing/club'),
  /** «Mi suscripción»: el club, su licencia entera; el técnico, solo lo que le toca a él y su licencia individual. */
  subscription: () => http<MySubscriptionDto>('/api/licensing/subscription'),
  /** Precios de la licencia de club y de cada técnico (público). */
  plans: () => http<LicensingCatalogDto>('/api/licensing/plans', { silent: true }),
  /** Contratar la licencia de club, con los técnicos que se quieran ya (0 = solo el club). */
  beginCheckout: (interval: BillingInterval, staffSeats: number) =>
    http<LicenseCheckoutDto>('/api/licensing/club/checkout', { method: 'POST', body: { interval, staffSeats } }),
  checkout: (sessionId: string) => http<LicenseCheckoutDto>(`/api/licensing/checkout/${encodeURIComponent(sessionId)}`),
  /** Pasarela simulada: el resultado de la tarjeta de prueba (nunca se envían los datos de la tarjeta). */
  simulatePayment: (sessionId: string, outcome: SimulatedPaymentOutcome) =>
    http<SimulatedPaymentDto>(`/api/licensing/checkout/${encodeURIComponent(sessionId)}/simulate`, { method: 'POST', body: { outcome } }),
  confirm: (sessionId: string) => http<ClubLicenseDto>(`/api/licensing/checkout/${encodeURIComponent(sessionId)}/confirm`, { method: 'POST' }),
  /** Facturación de la próxima renovación (durante la prueba, ya). */
  changeRenewal: (interval: BillingInterval) =>
    http<ClubLicenseDto>('/api/licensing/club/renewal', { method: 'PUT', body: { interval } }),
  /** Licencias de técnico del club: las que se añaden valen ya y se cobra al momento la parte que queda; las que se quitan, al renovar. */
  changeStaffSeats: (staffSeats: number) =>
    http<ClubLicenseChangeDto>('/api/licensing/club/staff-seats', { method: 'PUT', body: { staffSeats } }),
  /** Ampliaciones del espacio de vídeo de un equipo: las que se añaden valen ya y se cobra al momento la parte que queda; las que se quitan, al renovar. */
  changeTeamStoragePacks: (teamId: string, storagePacks: number) =>
    http<ClubLicenseChangeDto>(`/api/licensing/club/teams/${teamId}/storage-packs`, { method: 'PUT', body: { storagePacks } }),
  cancelRenewal: () => http<ClubLicenseDto>('/api/licensing/club/renewal/cancel', { method: 'POST' }),
  resumeRenewal: () => http<ClubLicenseDto>('/api/licensing/club/renewal/resume', { method: 'POST' }),
  /** Licencia individual del jugador o del entrenador (sus herramientas propias); la primera vez estrena la prueba. */
  mine: () => http<IndividualLicenseDto>('/api/licensing/me'),
  beginMyCheckout: (interval: BillingInterval) =>
    http<LicenseCheckoutDto>('/api/licensing/me/checkout', { method: 'POST', body: { interval } }),
  confirmMine: (sessionId: string) =>
    http<IndividualLicenseDto>(`/api/licensing/me/checkout/${encodeURIComponent(sessionId)}/confirm`, { method: 'POST' }),
  changeMyRenewal: (interval: BillingInterval) =>
    http<IndividualLicenseDto>('/api/licensing/me/renewal', { method: 'PUT', body: { interval } }),
  cancelMyRenewal: () => http<IndividualLicenseDto>('/api/licensing/me/renewal/cancel', { method: 'POST' }),
  resumeMyRenewal: () => http<IndividualLicenseDto>('/api/licensing/me/renewal/resume', { method: 'POST' }),
};
