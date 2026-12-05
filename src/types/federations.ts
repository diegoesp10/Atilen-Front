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
