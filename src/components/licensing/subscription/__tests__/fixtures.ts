import type { ClubLicenseDto, LicensedTeamDto, LicensingCatalogDto } from '@/types/api';

// Datos de prueba de «Mi suscripción»: el catálogo y la licencia de un club en su prueba, con un filial.

export const catalog: LicensingCatalogDto = {
  club: { monthlyPriceCents: 4900, yearlyPriceCents: 49000 },
  staffSeat: { monthlyPriceCents: 900, yearlyPriceCents: 9000 },
  currency: 'EUR',
  trialDays: 30,
  trialStaffSeats: 3,
  maxStaffSeats: 40,
  renewalGraceDays: 7,
  provider: 'mock',
  individualPlayer: { monthlyPriceCents: 490, yearlyPriceCents: 4900 },
  individualCoach: { monthlyPriceCents: 990, yearlyPriceCents: 9900 },
  storagePack: { monthlyPriceCents: 150, yearlyPriceCents: 1500 },
  includedStorageGb: 50,
  storagePackGb: 50,
  maxStoragePacks: 40,
  highlightsPerPlayer: 10,
  highlightsPerAccount: 200,
};

export const team = (teamId: string, teamName: string): LicensedTeamDto => ({ teamId, teamName, teamCrestUrl: null, squadId: null, staffCount: 1 });

export const license = (overrides: Partial<ClubLicenseDto> = {}): ClubLicenseDto => ({
  clubId: 'club',
  clubName: 'CD Vallobín',
  status: 'Trial',
  trialEndsOn: '2027-01-08',
  paidUntil: null,
  validUntil: '2027-01-08',
  daysLeft: 30,
  contracted: false,
  interval: null,
  autoRenew: false,
  nextInterval: null,
  staffSeats: 0,
  nextStaffSeats: null,
  staffLimit: 3,
  staffInUse: 2,
  renewsOn: null,
  renewalPriceCents: null,
  teams: [team('a', 'CD Vallobín'), team('b', 'CD Vallobín B')],
  storage: {
    includedGb: 50, packGb: 50, packs: 0, nextPacks: null, packsInEffect: 0,
    limitBytes: 50e9, usedBytes: 12e9, freeBytes: 38e9, full: false,
  },
  ...overrides,
});
