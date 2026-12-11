// Datos de prueba con la forma de los DTO de la API: cada fábrica da un objeto completo y válido, y el test cambia solo lo
// que le importa. Los ids son GUID, como los de la API.
import { ACCOUNT_KEY, TOKEN_KEY, TOKEN_UNTIL_KEY } from '@/stores/auth';
import type {
  TeamStorageDto,
  AccountDto,
  AuthResponse,
  ClubStorageDto,
  ClubTeamDto,
  CoachQualificationDto,
  MatchDto,
  MatchVideoDto,
  PerformanceDto,
  PlayerSquadDto,
  QualificationDocumentDto,
  SquadSummaryDto,
  TeamRefDto,
  VideoUploadDto,
} from '@/types/api';
import type { BoxOfficeDto, BoxOfficeTicketDto, ClubAttendanceTeamDto, MatchAttendanceDto } from '@/types/attendance';

let sequence = 0;
/** Un GUID distinto en cada llamada (el número va al final, para leerlo en los fallos). */
export const guid = () => `00000000-0000-4000-8000-${String(++sequence).padStart(12, '0')}`;

const base64Url = (value: unknown) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Un JWT con ese contenido (la web no comprueba la firma: solo lee iat, exp, sid y email). */
export function fakeJwt(payload: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000);
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ sid: 'session-1', iat: now, exp: now + 15 * 60, ...payload })}.firma`;
}

export function team(overrides: Partial<TeamRefDto> = {}): TeamRefDto {
  return { id: guid(), name: 'CD Vallobín', shortName: 'VAL', crestUrl: null, ...overrides };
}

export function match(overrides: Partial<MatchDto> = {}): MatchDto {
  return {
    id: guid(),
    seasonId: guid(),
    matchday: 7,
    kickoffAt: '2026-12-12T16:00:00Z',
    status: 'Scheduled',
    homeTeam: team({ name: 'CD Vallobín', shortName: 'VAL' }),
    awayTeam: team({ name: 'Real Titánico', shortName: 'TIT' }),
    homeGoals: null,
    awayGoals: null,
    venue: 'La Florida',
    ...overrides,
  };
}

export function squadSummary(overrides: Partial<SquadSummaryDto> = {}): SquadSummaryDto {
  return {
    id: guid(),
    teamId: guid(),
    teamName: 'CD Vallobín',
    teamShortName: 'VAL',
    teamCrestUrl: null,
    competitionId: guid(),
    competitionName: 'Tercera RFEF · Grupo 2',
    competitionLevel: 'National',
    seasonId: guid(),
    seasonLabel: '2026-27',
    visibility: 'Private',
    playersCount: 22,
    staffCount: 3,
    myRole: 'HeadCoach',
    ...overrides,
  };
}

export function playerSquad(overrides: Partial<PlayerSquadDto> = {}): PlayerSquadDto {
  return {
    squadId: guid(),
    squadPlayerId: guid(),
    teamId: guid(),
    teamName: 'CD Vallobín',
    teamShortName: 'VAL',
    teamCrestUrl: null,
    competitionId: guid(),
    competitionName: 'Tercera RFEF · Grupo 2',
    competitionLevel: 'National',
    seasonId: guid(),
    seasonLabel: '2026-27',
    shirtNumber: 9,
    visibility: 'Private',
    rosterEntryId: null,
    ...overrides,
  };
}

export function clubTeam(overrides: Partial<ClubTeamDto> = {}): ClubTeamDto {
  return {
    teamId: guid(),
    teamName: 'CD Vallobín',
    teamShortName: 'VAL',
    teamCrestUrl: null,
    competitionId: guid(),
    competitionName: 'Tercera RFEF · Grupo 2',
    seasonId: guid(),
    seasonLabel: '2026-27',
    seasonEndsOn: '2027-06-30',
    squadId: guid(),
    activeAppointments: 2,
    activePlayers: 18,
    license: 'Active',
    licenseValidUntil: '2027-06-30',
    ...overrides,
  };
}

// Las cuentas de los tests ya están verificadas (abrieron el enlace del alta): la que no, se pide con verifiedAt: null.
const VERIFIED_AT = '2026-10-01T10:00:00Z';

export function coachAccount(squads: SquadSummaryDto[] = [squadSummary()]): AccountDto {
  return {
    type: 'Coach',
    player: null,
    coach: { id: guid(), displayName: 'Pepe Rivero', squads, appointments: [], photoUrl: null },
    club: null,
    independent: squads.length === 0,
    verifiedAt: VERIFIED_AT,
  };
}

export function playerAccount(squad: PlayerSquadDto | null = playerSquad()): AccountDto {
  return {
    type: 'Player',
    player: { id: guid(), displayName: 'Marcos Díaz', position: 'Forward', birthDate: null, squad, photoUrl: null, publicProfile: false },
    coach: null,
    club: null,
    independent: squad === null,
    verifiedAt: VERIFIED_AT,
  };
}

export function clubAccount(teams: ClubTeamDto[] = [clubTeam()]): AccountDto {
  return {
    type: 'Club',
    player: null,
    coach: null,
    club: { id: guid(), name: 'CD Vallobín', teams, appointments: [], availableFilials: [] },
    independent: false,
    verifiedAt: VERIFIED_AT,
  };
}

export function authResponse(overrides: Partial<AuthResponse> = {}): AuthResponse {
  const accessToken = overrides.accessToken ?? fakeJwt();
  return { accessToken, expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(), account: coachAccount(), ...overrides };
}

/**
 * Deja en el navegador una sesión como la que guarda la web al entrar: el store de la sesión la recoge al crearse.
 * `untilMs` es hasta cuándo vale el token, con el reloj del dispositivo.
 */
export function storeSession({ token = fakeJwt(), account = coachAccount(), untilMs = Date.now() + 15 * 60_000 } = {}) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(TOKEN_UNTIL_KEY, String(untilMs));
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  return { token, account };
}

export function performance(overrides: Partial<PerformanceDto> = {}): PerformanceDto {
  return {
    id: guid(),
    rating: 6.8,
    matchId: guid(),
    squadId: guid(),
    squadPlayerId: guid(),
    playerName: 'Marcos Díaz',
    position: 'Forward',
    shirtNumber: 9,
    matchShirtNumber: 9,
    teamId: guid(),
    updatedAt: '2026-12-01T10:00:00Z',
    playerPhotoUrl: null,
    started: true,
    minutesPlayed: 90,
    goals: 0,
    assists: 0,
    shots: 0,
    shotsOnTarget: 0,
    keyPasses: 0,
    tackles: 0,
    interceptions: 0,
    saves: 0,
    yellowCards: 0,
    redCard: false,
    notes: null,
    fouls: 0,
    ballLosses: 0,
    recoveries: 0,
    passesCompleted: 0,
    passesAttempted: 0,
    clearances: 0,
    ...overrides,
  };
}

export function uploadSession(overrides: Partial<VideoUploadDto> = {}): VideoUploadDto {
  return {
    uploadId: guid(),
    squadId: guid(),
    matchId: guid(),
    part: 'Full',
    fileName: 'partido.mp4',
    sizeBytes: 10,
    chunkSize: 4,
    totalChunks: 3,
    receivedBytes: 0,
    nextChunk: 0,
    complete: false,
    expiresAt: '2026-12-06T10:00:00Z',
    ...overrides,
  };
}

export function matchVideo(overrides: Partial<MatchVideoDto> = {}): MatchVideoDto {
  return {
    id: guid(),
    matchId: guid(),
    squadId: guid(),
    teamId: guid(),
    teamName: 'CD Vallobín',
    part: 'Full',
    title: 'CD Vallobín vs Real Titánico 12-12-2026',
    fileName: 'partido.mp4',
    contentType: 'video/mp4',
    sizeBytes: 10,
    uploadedAt: '2026-12-12T20:00:00Z',
    uploadedBy: 'Pepe Rivero',
    access: 'Owner',
    canWatch: true,
    canDownload: true,
    canDelete: true,
    status: 'Ready',
    progress: 100,
    originalSizeBytes: null,
    durationSeconds: 5400,
    height: 1080,
    processingError: null,
    views: 0,
    canSeeViewers: true,
    ...overrides,
  };
}

export function teamStorage(overrides: Partial<TeamStorageDto> = {}): TeamStorageDto {
  return {
    teamId: guid(),
    teamName: 'CD Vallobín',
    teamCrestUrl: null,
    packs: 0,
    limitBytes: 100e9,
    usedBytes: 40e9,
    freeBytes: 60e9,
    full: false,
    ...overrides,
  };
}

/** El espacio de un club con un equipo: los totales salen de sus equipos si se pasan. */
export function clubStorage(overrides: Partial<ClubStorageDto> = {}): ClubStorageDto {
  const teams = overrides.teams ?? [teamStorage(overrides)];
  return {
    includedGb: 100,
    packGb: 100,
    packs: teams.reduce((sum, t) => sum + t.packs, 0),
    nextPacks: null,
    limitBytes: teams.reduce((sum, t) => sum + t.limitBytes, 0),
    usedBytes: teams.reduce((sum, t) => sum + t.usedBytes, 0),
    freeBytes: teams.reduce((sum, t) => sum + t.freeBytes, 0),
    full: teams.some((t) => t.full),
    teams,
    ...overrides,
  };
}

export function boxOfficeTicket(overrides: Partial<BoxOfficeTicketDto> = {}): BoxOfficeTicketDto {
  return { id: guid(), name: 'General', priceCents: 500, count: 0, amountCents: 0, mine: 0, ...overrides };
}

export function boxOffice(overrides: Partial<BoxOfficeDto> = {}): BoxOfficeDto {
  const game = match();
  return {
    matchId: game.id,
    teamName: 'CD Vallobín',
    match: game,
    currency: 'EUR',
    status: 'Open',
    canOpen: true,
    byDoor: false,
    openedAt: '2026-12-12T15:00:00Z',
    closedAt: null,
    tickets: [boxOfficeTicket()],
    freeEntries: 0,
    freeEntriesMine: 0,
    people: 0,
    revenueCents: 0,
    peopleMine: 0,
    revenueMineCents: 0,
    otherDevices: 0,
    stamp: 'stamp-1',
    doorToken: null,
    doorLinkLastDay: null,
    own: null,
    ...overrides,
  };
}

/** Un equipo del club con taquilla, con su liga de la temporada. */
export function attendanceTeam(overrides: Partial<ClubAttendanceTeamDto> = {}): ClubAttendanceTeamDto {
  return { teamId: guid(), teamName: 'CD Vallobín', shortName: 'VAL', crestUrl: null, competitionName: 'Regional Preferente', ...overrides };
}

/** La taquilla de un partido en casa ya jugado y apuntado (300 personas, 250 entradas a 5 €). */
export function matchAttendance(overrides: Partial<MatchAttendanceDto> = {}): MatchAttendanceDto {
  const game = overrides.match ?? match({ status: 'Played', homeGoals: 2, awayGoals: 1, kickoffAt: '2026-11-15T16:00:00Z' });
  return {
    matchId: game.id,
    teamId: guid(),
    teamName: 'CD Vallobín',
    match: game,
    started: true,
    isToday: false,
    canOpen: false,
    canRecord: true,
    recorded: true,
    prepared: false,
    isOpen: false,
    openedAt: null,
    closedAt: null,
    spectators: 300,
    freeEntries: 50,
    ticketsSold: 250,
    revenueCents: 125_000,
    tickets: [{ id: guid(), name: 'General', priceCents: 500, sold: 250, amountCents: 125_000 }],
    notes: null,
    updatedAt: '2026-11-15T19:00:00Z',
    hasDoorLink: false,
    stamp: 'stamp-1',
    own: null,
    ...overrides,
  };
}

/** Una titulación de un técnico: su Licencia UEFA B, pública y sin documento. */
export function coachQualification(overrides: Partial<CoachQualificationDto> = {}): CoachQualificationDto {
  return {
    id: guid(),
    kind: 'CoachingLicense',
    kindLabel: 'Título de entrenador',
    title: 'Licencia UEFA B',
    institution: 'Escuela de Entrenadores de la RFFPA',
    startYear: 2019,
    endYear: 2021,
    inProgress: false,
    details: null,
    isPublic: true,
    showsDocument: false,
    document: null,
    ...overrides,
  };
}

/** El documento de una titulación: el título escaneado en PDF. */
export function qualificationDocument(overrides: Partial<QualificationDocumentDto> = {}): QualificationDocumentDto {
  return {
    fileName: 'uefa-b.pdf',
    contentType: 'application/pdf',
    sizeBytes: 245_760,
    uploadedAt: '2026-12-01T10:00:00Z',
    url: `/api/coaches/${guid()}/qualifications/${guid()}/document`,
    ...overrides,
  };
}

/** La respuesta de la API: JSON (o vacía con null) con ese estado. */
export function jsonResponse(body: unknown, status = 200, statusText = ''): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    statusText,
    headers: body === null ? {} : { 'Content-Type': 'application/json' },
  });
}
