import { alertsApi } from './alerts';
import { attendanceApi } from './attendance';
import { authApi } from './auth';
import { boxOfficeApi } from './boxOffice';
import { clubAgendaApi } from './clubAgenda';
import { clubsApi } from './clubs';
import { coachesApi } from './coaches';
import { competitionsApi } from './competitions';
import { highlightsApi } from './highlights';
import { licensingApi } from './licensing';
import { matchesApi } from './matches';
import { passesApi } from './passes';
import { passkeysApi } from './passkeys';
import { personalApi } from './personal';
import { playersApi } from './players';
import { prefetchApi } from './prefetch';
import { presenceApi } from './presence';
import { pilotApi } from './pilot';
import { privacyApi } from './privacy';
import { pushApi } from './push';
import { refereesApi } from './referees';
import { reschedulesApi } from './reschedules';
import { searchApi } from './search';
import { seasonsApi } from './seasons';
import { squadsApi } from './squads';
import { statsApi } from './stats';
import { teamsApi } from './teams';
import { trainingsApi } from './trainings';
import { videosApi } from './videos';

/** Todas las llamadas a la API, por recurso: cada uno en su archivo de src/api/, con lo que hace cada llamada. */
export const api = {
  prefetch: prefetchApi,
  privacy: privacyApi,
  /** El formulario público para que un club pida el piloto mientras la beta está cerrada. */
  pilot: pilotApi,
  seasons: seasonsApi,
  auth: authApi,
  /** Entrar con huella o cara: los dispositivos de la cuenta y los retos para darlos de alta y para entrar con ellos. */
  passkeys: passkeysApi,
  players: playersApi,
  coaches: coachesApi,
  clubs: clubsApi,
  squads: squadsApi,
  presence: presenceApi,
  search: searchApi,
  referees: refereesApi,
  alerts: alertsApi,
  push: pushApi,
  trainings: trainingsApi,
  licensing: licensingApi,
  personal: personalApi,
  competitions: competitionsApi,
  teams: teamsApi,
  matches: matchesApi,
  /** Cambio de horario de un partido entre los dos equipos (club y técnicos con licencia), hasta mandarlo a la federación. */
  reschedules: reschedulesApi,
  videos: videosApi,
  /** Jugadas destacadas: la biblioteca de cada técnico y cada jugador, recortada del vídeo de sus partidos. */
  highlights: highlightsApi,
  passes: passesApi,
  clubAgenda: clubAgendaApi,
  attendance: attendanceApi,
  boxOffice: boxOfficeApi,
  stats: statsApi,
};
