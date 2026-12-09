// --- Lesiones: catálogo, historial, documentos y propuestas del acta ---

/** Código de un tipo del catálogo de lesiones (lo mantiene el administrador; solo se enseña su nombre). */
export type InjuryType = string;

export interface InjuryTypeDto {
  type: InjuryType;
  label: string;
  /** Duración media orientativa en días; null si no hay referencia. */
  averageDays: number | null;
  /** Clase de sitio que pregunta (qué músculo, qué hueso...); null si tiene un sitio fijo o no pregunta dónde fue. */
  siteKind: BodySiteKind | null;
  /** Sitio fijo (el tobillo en el esguince de tobillo); null si no tiene. */
  baseSite: string | null;
  /** Con sitio fijo, lo que lo precisa si se sabe; con clase, solo esos sitios (vacía: todos los de la clase). */
  sites: string[];
  /** Se pregunta el grado (I, II o III). */
  graded: boolean;
  /** false = retirado: no se ofrece para lesiones nuevas; sale para corregir las que ya lo tienen. */
  active: boolean;
}

/** Lo que es cada sitio del cuerpo: se pregunta «¿Qué músculo?», «¿Qué hueso?»... Las articulaciones son también zonas. */
export type BodySiteKind = 'Zone' | 'Muscle' | 'Bone' | 'Tendon' | 'Ligament' | 'Joint' | 'Cartilage';

/** De la cabeza a los pies: agrupa los sitios al elegirlos. */
export type BodyRegion =
  | 'Head'
  | 'Neck'
  | 'Shoulder'
  | 'Arm'
  | 'Elbow'
  | 'Forearm'
  | 'Wrist'
  | 'Hand'
  | 'Chest'
  | 'Abdomen'
  | 'Back'
  | 'Hip'
  | 'Thigh'
  | 'Knee'
  | 'Leg'
  | 'Ankle'
  | 'Foot';

/** Cómo concuerda el lado con el nombre del sitio: «rodilla izquierda», «isquiotibiales izquierdos». */
export type BodySiteAgreement = 'Masculine' | 'Feminine' | 'MasculinePlural' | 'FemininePlural';

export type BodySide = 'Left' | 'Right' | 'Both';

/** Grado: I distensión, II rotura parcial, III rotura completa. */
export type InjuryGrade = 'I' | 'II' | 'III';

/** Cómo se produjo: con contacto, sin contacto o por sobrecarga. */
export type InjuryMechanism = 'Contact' | 'NonContact' | 'Overuse';

/** Un sitio del cuerpo del catálogo: músculo (con su grupo), hueso, tendón, ligamento, articulación, cartílago o zona. */
export interface BodySiteDto {
  code: string;
  label: string;
  kind: BodySiteKind;
  region: BodyRegion;
  /** Grupo al que pertenece (el bíceps femoral, a los isquiotibiales); null si no está en ninguno. */
  parent: string | null;
  /** Hay izquierdo y derecho: se pregunta el lado. */
  paired: boolean;
  agreement: BodySiteAgreement;
  /** false = retirado: no se ofrece para lesiones nuevas, pero las que ya lo tienen lo enseñan. */
  active: boolean;
}

/** Dónde se lesionó: un partido de liga del equipo (ya jugado) o un entrenamiento de la plantilla (ya empezado). */
export type InjuryOccasionKind = 'Match' | 'Training';

export interface InjuryOccasionDto {
  kind: InjuryOccasionKind;
  /** Id del partido o de la sesión de entrenamiento. */
  id: string;
  /** Día (YYYY-MM-DD) del partido o del entrenamiento. */
  day: string;
  /** «J11 · Local – Visitante» o el título del entrenamiento. */
  label: string;
  /** Hora del saque o del comienzo; solo en la lista para elegir. */
  at?: string | null;
}

export interface InjuryDto {
  id: string;
  squadPlayerId: string;
  playerName: string;
  shirtNumber: number | null;
  type: InjuryType;
  typeLabel: string;
  averageDays: number | null;
  reason: string | null;
  /** Fechas en formato YYYY-MM-DD. */
  startedOn: string;
  expectedReturnOn: string | null;
  returnedOn: string | null;
  active: boolean;
  /** Días de baja contados desde el parte: hasta hoy si sigue lesionado, hasta el alta si ya la tiene (de quien causó baja en la plantilla, hasta ese día). */
  daysOut: number;
  /** Pruebas e informes (radiografías, informes del hospital...), los últimos primero. */
  documents: InjuryDocumentDto[];
  /** El jugador causó baja en la plantilla: la lesión es historial (se consulta y se puede borrar, no se cambia). */
  playerLeft?: boolean;
  /** Cuándo se registró el parte en la app; no cambia al corregir las fechas. */
  reportedAt?: string | null;
  /** La vuelta que se previó al dar el parte, para comparar lo previsto con lo real. */
  initialExpectedReturnOn?: string | null;
  /** Días de baja previstos ahora (del parte a la vuelta prevista). */
  expectedDays?: number | null;
  /** Días de baja previstos al dar el parte. */
  initialExpectedDays?: number | null;
  /** Solo si sigue lesionado y hay vuelta prevista: días que faltan para ella (negativo si ya ha pasado). */
  daysLeft?: number | null;
  /** La lesión superada de la que esta es recaída; null si no lo es. */
  relapseOfInjuryId?: string | null;
  /** Viene de la temporada anterior: la misma lesión, que seguía abierta al cambiar de temporada, con su parte. */
  continuesInjuryId?: string | null;
  /** Día en que pasó sin el alta a la temporada siguiente: aquí es historial y se lleva desde allí. */
  continuedOn?: string | null;
  /** El partido o el entrenamiento en que se lesionó; null si fue en otro sitio o no se sabe. */
  occasion?: InjuryOccasionDto | null;
  /** Sitio del cuerpo (código del catálogo); null si el tipo no pregunta dónde fue. */
  site?: string | null;
  siteLabel?: string | null;
  /** Lado, si el sitio tiene dos. */
  side?: BodySide | null;
  /** Dónde fue, para leer: «Rodilla izquierda», «Ligamento cruzado anterior (LCA), rodilla derecha». */
  location?: string | null;
  grade?: InjuryGrade | null;
  mechanism?: InjuryMechanism | null;
}

/** El historial de lesiones de un jugador en el club: las de esta temporada y las de otras (y otros equipos del club). */
export interface PlayerInjuryHistoryDto {
  squadPlayerId: string;
  /** La abierta primero y después de la más reciente a la más antigua. */
  injuries: InjuryHistoryEntryDto[];
  totals: InjuryHistoryTotalsDto;
}

export interface InjuryHistoryEntryDto {
  injury: InjuryDto;
  squadId: string;
  teamName: string;
  seasonLabel: string;
  /** Es de otra plantilla del club (otra temporada u otro equipo): aquí se consulta; se corrige desde aquella. */
  otherSquad: boolean;
  /** Si pasó abierta desde otra temporada, la del parte (es la misma lesión y sale una sola vez). */
  fromSeasonLabel?: string | null;
}

export interface InjuryHistoryTotalsDto {
  injuries: number;
  /** Lesiones superadas: las que tienen el alta. */
  recovered: number;
  /** Días de baja de todas (la abierta, hasta hoy). */
  daysOut: number;
  /** Media de días del parte al alta de las superadas; null si no hay ninguna. */
  averageRecoveryDays: number | null;
  /** Cuántas fueron recaídas de una anterior. */
  relapses: number;
}

/** Recaída: vuelve a lesionarse de lo mismo después del alta. Es una lesión nueva enlazada a la superada. */
export interface RelapseRequest {
  startedOn: string;
  expectedReturnOn: string | null;
  reason: string | null;
  /** Dónde volvió a lesionarse: un partido o un entrenamiento (como mucho uno de los dos). */
  matchId?: string | null;
  trainingSessionId?: string | null;
  /** Sitio y lado; sin ellos, los de la lesión anterior (es la misma lesión que vuelve). */
  site?: string | null;
  side?: BodySide | null;
  grade?: InjuryGrade | null;
  mechanism?: InjuryMechanism | null;
}

export type InjuryDocumentKind = 'Imaging' | 'MedicalReport' | 'Other';

export interface InjuryDocumentDto {
  id: string;
  kind: InjuryDocumentKind;
  kindLabel: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  note: string | null;
  uploadedAt: string;
  /** Ruta de la API que lo sirve: se pide con la sesión (httpBlob), un enlace normal no manda el token. */
  url: string;
}

export interface InjuryRequest {
  squadPlayerId: string | null;
  type: InjuryType;
  reason: string | null;
  startedOn: string;
  expectedReturnOn: string | null;
  /** Al registrar una posible lesión de la crónica: queda registrada y su aviso, resuelto. */
  proposalId?: string | null;
  /** Dónde se lesionó: un partido o un entrenamiento (como mucho uno de los dos); sin ninguno, en otro sitio o no se sabe. */
  matchId?: string | null;
  trainingSessionId?: string | null;
  /** Sitio del cuerpo, el que pregunta el tipo (con sitio fijo, si no se precisa, ese). */
  site?: string | null;
  /** Lado, obligatorio si el sitio tiene dos. */
  side?: BodySide | null;
  /** Grado, si el tipo lo lleva y se sabe. */
  grade?: InjuryGrade | null;
  /** Cómo se produjo, si se sabe. */
  mechanism?: InjuryMechanism | null;
}

/**
 * Posible lesión que cuenta la crónica de un partido (futbolasturiano.es): no es una lesión hasta que el club o el cuerpo
 * técnico la registran; también la pueden descartar. matchDate es el día del partido (el parte que se propone) y minute,
 * el minuto en que dejó el campo según el acta oficial.
 */
export interface InjuryProposalDto {
  id: string;
  squadPlayerId: string;
  playerName: string;
  matchId: string;
  matchday: number;
  matchDate: string;
  homeTeam: string;
  awayTeam: string;
  minute: number | null;
  excerpt: string;
  phrase: string;
  sourceUrl: string;
  suggestedType: InjuryType | null;
  /** Sitio del cuerpo que nombra la crónica, entre los que pregunta el tipo sugerido; null si no lo dice. */
  suggestedSite?: string | null;
  /** Lado que dice la crónica, si el sitio tiene dos. */
  suggestedSide?: BodySide | null;
  detectedAt: string;
}

/** Lesión de la plantilla en un partido, para sus sucesos: confirmed false es una posible sin registrar (solo club y cuerpo técnico). */
export interface MatchInjuryDto {
  squadPlayerId: string;
  playerName: string;
  minute: number | null;
  phrase: string;
  confirmed: boolean;
  injuryId: string | null;
  proposalId: string | null;
  typeLabel: string | null;
  /** Su línea en el acta oficial, para marcarlo también en la alineación. */
  sheetLineId?: string | null;
  /** Dónde fue la lesión registrada («Rodilla izquierda»); null si no lo dice o es una posible lesión. */
  location?: string | null;
}

/** Un tipo del catálogo de lesiones, como lo ve el administrador. */
export interface AdminInjuryTypeDto {
  code: string;
  label: string;
  /** Duración media orientativa en días; null si no hay referencia. */
  averageDays: number | null;
  sortOrder: number;
  /** false = retirado: no se ofrece para lesiones nuevas, pero sigue en las que ya lo tienen. */
  active: boolean;
  /** Lesiones guardadas con este tipo; con alguna no se puede borrar. */
  injuries: number;
  /** Clase de sitio que pregunta; null si tiene sitio fijo o no pregunta dónde fue. */
  siteKind: BodySiteKind | null;
  /** Sitio fijo; null si no tiene. */
  baseSite: string | null;
  /** Con sitio fijo, lo que lo precisa; con clase, solo esos (vacía: todos los de la clase). */
  sites: string[];
  graded: boolean;
  updatedAt: string;
}

export type SaveInjuryTypeRequest = Pick<
  AdminInjuryTypeDto,
  'label' | 'averageDays' | 'sortOrder' | 'active' | 'siteKind' | 'baseSite' | 'sites' | 'graded'
>;

/** Un sitio del catálogo del cuerpo, como lo ve el administrador. */
export interface AdminBodySiteDto extends BodySiteDto {
  sortOrder: number;
  /** Lesiones guardadas en este sitio. */
  injuries: number;
  /** Tipos de lesión que lo tienen como sitio fijo o en su lista. */
  types: number;
  /** Sitios de su grupo, si es un grupo. */
  children: number;
  updatedAt: string;
}

export type SaveBodySiteRequest = Pick<
  AdminBodySiteDto,
  'label' | 'kind' | 'region' | 'parent' | 'paired' | 'agreement' | 'sortOrder' | 'active'
>;
