import type { MatchDto } from './matches';

// --- Pases por partido: lo único que abre lo interno (acta interna y vídeo) a quien no es de la plantilla ---

export type MatchPassStatus = 'Pending' | 'Redeemed' | 'Revoked' | 'Expired';
export type MatchPassRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface MatchPassDto {
  id: string;
  code: string;
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number;
  currency: string;
  /** Para quién es, como nota del club. */
  recipient: string | null;
  status: MatchPassStatus;
  fromRequest: boolean;
  /** Cuenta a la que va ligado (la de la solicitud o la elegida al mandarlo): solo ella puede canjearlo. Null = cualquiera con el código. */
  forAccount: string | null;
  createdAt: string;
  /** Hasta cuándo se puede canjear. */
  expiresAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
  canRevoke: boolean;
}

export interface MatchPassesDto {
  squadId: string;
  matchId: string;
  sheetPriceCents: number;
  videoPriceCents: number;
  currency: string;
  /** Lo que se queda el club de cada venta; el resto es de la plataforma. */
  clubSharePercent: number;
  hasSheet: boolean;
  hasVideo: boolean;
  openToRequests: boolean;
  /** El club tiene activa su cuenta de cobro; sin ella, los pases solo pueden ser gratis. */
  canCharge: boolean;
  passes: MatchPassDto[];
}

export interface CreateMatchPassRequest {
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  /** Céntimos; null = el precio del club para ese partido. */
  priceCents: number | null;
  recipient: string | null;
  /** Mandarlo a esa cuenta (una fila del buscador de destinatarios): solo ella podrá canjearlo y le llega un aviso. */
  sendTo?: PassRecipientRef | null;
}

export type PassRecipientKind = 'Club' | 'Coach' | 'Player';

/** La cuenta a la que se manda un pase, por su perfil (el club, el técnico o el jugador). */
export interface PassRecipientRef {
  kind: PassRecipientKind;
  id: string;
}

export interface PassRecipientDto extends PassRecipientRef {
  name: string;
  /** Por qué sale: «Club», «Técnico» o «Jugador» con sus equipos, o cómo trató ya contigo (pidió acceso, canjeó o recibió un pase). */
  detail: string;
}

export interface PassPreviewDto {
  code: string;
  status: MatchPassStatus;
  squadId: string;
  teamId: string;
  teamName: string;
  clubName: string;
  match: MatchDto;
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number;
  currency: string;
  expiresAt: string;
  /** Ya lo canjeó esta cuenta. */
  mine: boolean;
  /** Es para otra cuenta (de su solicitud o se lo mandaron a ella) o ya lo canjeó otra: esta cuenta no puede canjearlo. */
  forSomeoneElse: boolean;
  /** El club que lo da tiene activa su cuenta de cobro; sin ella, un pase con precio no se puede canjear todavía. */
  clubCanCharge: boolean;
  /** Técnico que se lo mandó a esta cuenta; null si lo mandó el club, salió de una solicitud o el pase no es para ella. */
  sentByCoach: string | null;
}

export interface MyPassDto {
  id: string;
  code: string;
  squadId: string;
  teamId: string;
  teamName: string;
  match: MatchDto;
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number;
  currency: string;
  redeemedAt: string;
}

export interface MyPassRequestDto {
  id: string;
  squadId: string;
  teamId: string;
  teamName: string;
  match: MatchDto;
  wantsSheet: boolean;
  wantsVideo: boolean;
  message: string | null;
  status: MatchPassRequestStatus;
  createdAt: string;
  decidedAt: string | null;
  /** Código del pase aprobado (para canjearlo). */
  passCode: string | null;
  passPriceCents: number | null;
  passIncludesSheet: boolean;
  passIncludesVideo: boolean;
  passRedeemed: boolean;
}

/** Pase que solo puede canjear esta cuenta (de una solicitud suya aprobada o que le han mandado) y que aún no ha canjeado. */
export interface MyPendingPassDto {
  id: string;
  /** Se canjea en /pase/{code}. */
  code: string;
  squadId: string;
  teamId: string;
  teamName: string;
  clubName: string;
  match: MatchDto;
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number;
  currency: string;
  /** Pending (se puede canjear hasta expiresAt), Expired (caducó sin canjearse) o Revoked (el club lo retiró antes). */
  status: MatchPassStatus;
  createdAt: string;
  expiresAt: string;
  /** El club que lo da tiene activa su cuenta de cobro; sin ella, uno con precio no se puede canjear todavía. */
  clubCanCharge: boolean;
  /** Salió de una solicitud suya que el club aprobó; si no, se lo mandaron sin pedirlo. */
  fromRequest: boolean;
  /** Técnico que se lo mandó; null si lo mandó el club (clubName) o salió de una solicitud. */
  sentByCoach: string | null;
}

export interface MyPassesDto {
  passes: MyPassDto[];
  requests: MyPassRequestDto[];
  /** Por canjear: primero los que aún valen (el que caduca antes, arriba), luego los caducados y los retirados. */
  toRedeem: MyPendingPassDto[];
}

/** Un pase que ha dado la cuenta, con su partido y quién lo dio. */
export interface GivenPassDto {
  /** Como en la pestaña «Pases» del acta interna; canRevoke solo si quien pregunta sigue llevando esa plantilla. */
  pass: MatchPassDto;
  squadId: string;
  teamId: string;
  teamName: string;
  match: MatchDto;
  /** Técnico que lo generó; null si lo dio el club (también los de sus solicitudes aprobadas). */
  givenByCoach: string | null;
}

export interface GivenPassesDto {
  /** Puede dar pases ahora: un club con equipos o alguien del cuerpo técnico vigente de una plantilla. */
  canGive: boolean;
  /** Los 500 más recientes. */
  passes: GivenPassDto[];
}

export interface GiveableMatchDto {
  match: MatchDto;
  /** Hay acta interna registrada: el pase puede incluirla. */
  hasSheet: boolean;
  /** Hay vídeo subido: el pase puede incluirlo. */
  hasVideo: boolean;
}

/** Plantilla de la que la cuenta puede dar pases, con sus partidos ya jugados (el más reciente, primero). */
export interface GiveableSquadDto {
  squadId: string;
  teamId: string;
  teamName: string;
  competitionName: string;
  seasonLabel: string;
  matches: GiveableMatchDto[];
}

export interface PassAccessRequest {
  squadId: string;
  matchId: string;
  wantsSheet: boolean;
  wantsVideo: boolean;
  message: string | null;
}

export interface ClubPassRequestDto {
  id: string;
  squadId: string;
  teamId: string;
  teamName: string;
  match: MatchDto;
  requesterName: string;
  wantsSheet: boolean;
  wantsVideo: boolean;
  message: string | null;
  status: MatchPassRequestStatus;
  createdAt: string;
  decidedAt: string | null;
  hasVideo: boolean;
  sheetPriceCents: number;
  videoPriceCents: number;
  currency: string;
  passCode: string | null;
  passRedeemed: boolean;
}

export interface ApprovePassRequest {
  includesSheet: boolean;
  includesVideo: boolean;
  allowsDownload: boolean;
  priceCents: number | null;
}

export interface MatchPassPriceDto {
  squadId: string;
  matchId: string;
  teamId: string;
  teamName: string;
  match: MatchDto;
  hasSheet: boolean;
  hasVideo: boolean;
  openToRequests: boolean;
  /** Precio propio del partido; null = el del club. */
  sheetPriceCents: number | null;
  videoPriceCents: number | null;
  effectiveSheetPriceCents: number;
  effectiveVideoPriceCents: number;
}

export interface ClubPassPricesDto {
  sheetPriceCents: number;
  videoPriceCents: number;
  currency: string;
  /** Lo que se queda el club de cada venta (el resto es de la plataforma). */
  clubSharePercent: number;
  /** El club tiene activa su cuenta de cobro; sin ella, los precios solo pueden ser 0 (pases gratis). */
  canCharge: boolean;
  matches: MatchPassPriceDto[];
}

export interface PassSaleDto {
  id: string;
  paidAt: string;
  teamName: string;
  match: MatchDto | null;
  buyer: string | null;
  includesSheet: boolean;
  includesVideo: boolean;
  amountCents: number;
  clubShareCents: number;
  platformShareCents: number;
  currency: string;
  provider: string;
}

export interface PassEarningsDto {
  salesCount: number;
  grossCents: number;
  clubShareCents: number;
  platformShareCents: number;
  currency: string;
  clubSharePercent: number;
  recent: PassSaleDto[];
}

export interface ClubEarningsRowDto {
  clubId: string;
  clubName: string;
  salesCount: number;
  grossCents: number;
  clubShareCents: number;
  platformShareCents: number;
}

export interface PlatformPassEarningsDto {
  salesCount: number;
  grossCents: number;
  clubShareCents: number;
  platformShareCents: number;
  currency: string;
  clubs: ClubEarningsRowDto[];
}
