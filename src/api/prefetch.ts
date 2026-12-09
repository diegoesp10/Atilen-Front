import { prefetch } from './http';

/** Lo que una página va a pedir en cuanto llegue su primera respuesta: sale ya, a la vez (prefetch en http.ts). */
export const prefetchApi = {
  officialSheet: (matchId: string) => prefetch(`/api/matches/${matchId}/official-sheet`),
  squad: (squadId: string) => prefetch(`/api/squads/${squadId}`),
  callUp: (squadId: string, matchId: string) => prefetch(`/api/squads/${squadId}/matches/${matchId}/callup`),
  grounds: (squadId: string) => prefetch(`/api/squads/${squadId}/grounds`),
};
