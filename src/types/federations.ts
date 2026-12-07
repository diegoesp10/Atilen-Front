import type { Position } from './api';

/** Las diecisiete comunidades autónomas y las dos ciudades autónomas: cada una con su federación de fútbol. Lista fija. */
export type Community =
  | 'Andalucia'
  | 'Aragon'
  | 'Asturias'
  | 'Baleares'
  | 'Canarias'
  | 'Cantabria'
  | 'CastillaLaMancha'
  | 'CastillaYLeon'
  | 'Cataluna'
  | 'Ceuta'
  | 'ComunidadValenciana'
  | 'Extremadura'
  | 'Galicia'
  | 'LaRioja'
  | 'Madrid'
  | 'Melilla'
  | 'Murcia'
  | 'Navarra'
  | 'PaisVasco';

/** La federación nacional (sin comunidad) o la de una comunidad, con el correo al que la app manda los cambios de horario. */
export interface FederationDto {
  /** null en la Federación Nacional. */
  community: Community | null;
  /** «Federación Nacional (RFEF)» o el nombre de la comunidad. */
  name: string;
  /** null si el administrador aún no lo ha puesto: los clubes imprimen el acuerdo. */
  email: string | null;
  /** A la atención de quién va el correo («Comité de Competición…»). */
  attention: string | null;
  updatedAt: string | null;
}

export interface CommunityDto {
  community: Community;
  name: string;
}

/** Para la administración: la nacional y la de cada comunidad, por orden alfabético. */
export interface FederationsDto {
  national: FederationDto;
  communities: FederationDto[];
}

/** De dónde sale la comunidad de un equipo: la ha elegido su club, la provincia de su ficha, su liga o, si no, Asturias. */
export type CommunitySource = 'Club' | 'Province' | 'League' | 'Default';

/** Las dos federaciones de un equipo: la nacional y la de su comunidad. */
export interface TeamFederationsDto {
  teamId: string;
  teamName: string;
  community: Community;
  communitySource: CommunitySource;
  national: FederationDto;
  regional: FederationDto;
}

/** Las federaciones del club que mira: la comunidad que vale, la elegida (si la hay), la que sale sola y las dos federaciones. */
export interface ClubFederationsDto {
  community: Community;
  /** null: sale sola por la provincia o la liga de sus equipos. */
  chosen: Community | null;
  detected: Community;
  detectedFrom: CommunitySource;
  national: FederationDto;
  regional: FederationDto;
  communities: CommunityDto[];
}

/**
 * Si se pueden traer las fichas de la federación a una plantilla: Available o el motivo. NoSource: la app aún no lee esa
 * federación; PastSeason: la plantilla es de otra temporada; NotPublished: la federación no publica esa categoría;
 * TeamNotLinked: el equipo aún no está enlazado con su web.
 */
export type FederationRosterAvailability = 'Available' | 'NoSource' | 'PastSeason' | 'NotPublished' | 'TeamNotLinked';

/** De qué federación se traen las fichas de una plantilla: la de la comunidad de su equipo. */
export interface FederationRosterSourceDto {
  community: Community;
  communityName: string;
  availability: FederationRosterAvailability;
  /** La categoría de la liga del equipo, para explicar NotPublished. */
  category: string | null;
}

/** Una persona con ficha en la federación que no está en la plantilla. */
export interface FederationNewPlayerDto {
  /** El nombre que tendrá la ficha, tal como hay que mandarlo al importar. */
  fullName: string;
  /** La posición de su ficha publicada, para proponerla; la federación no la publica. */
  suggestedPosition: Position | null;
  /** Una ficha de la plantilla con su mismo primer apellido sin pareja en la federación: puede ser la misma persona. */
  possibleMatch: string | null;
  /** La federación solo publica su nombre de pila: no se sabe si ya está. */
  givenNameOnly: boolean;
}

export interface FederationLeftPlayerDto {
  squadPlayerId: string;
  fullName: string;
}

/** Encaja con una ficha de la plantilla que también encaja con otra persona: no se puede añadir hasta aclararlo. */
export interface FederationUnclearPlayerDto {
  fullName: string;
  squadPlayerId: string;
  squadPlayerName: string;
}

/** Las fichas de la federación comparadas con la plantilla, sin añadir nada. */
export interface FederationRosterPreviewDto {
  community: Community;
  communityName: string;
  published: number;
  alreadyIn: number;
  new: FederationNewPlayerDto[];
  left: FederationLeftPlayerDto[];
  unclear: FederationUnclearPlayerDto[];
}

/** Una ficha nueva que se añade, con la posición que elige el cuerpo técnico (obligatoria). */
export interface FederationRosterChoice {
  fullName: string;
  position: Position;
}
