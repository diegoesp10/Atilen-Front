// --- Campos de fútbol ---

/** Un campo de fútbol de la liga (dato público): dirección y punto exacto de OpenStreetMap si se ha encontrado. */
export interface GroundDto {
  id: string;
  name: string;
  address: string | null;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  /** Hay punto exacto en el mapa; sin él, mapsUrl abre la búsqueda del campo por su nombre. */
  located: boolean;
  mapsUrl: string;
  /** Equipos de la liga que juegan ahí como locales. */
  homeTeams: string[];
}

export interface SquadGroundsDto {
  /** El campo habitual del equipo como local; null si sus partidos no traen campo. */
  homeGroundId: string | null;
  /** Primero el de casa y luego por nombre. */
  grounds: GroundDto[];
}
