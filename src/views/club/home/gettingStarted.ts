import type { ClubDto } from '@/types/api';

/** Cada paso de la guía de primeros pasos de un club, en el orden en que se dan. */
export type GettingStartedKey = 'verify' | 'teams' | 'squad' | 'appoint' | 'redeem' | 'players' | 'license';

export interface GettingStartedStep {
  key: GettingStartedKey;
  title: string;
  /** Qué falta y cómo se hace; hecho, solo el título. */
  detail: string;
  done: boolean;
}

/**
 * Los pasos para poner en marcha un club, sacados de lo que ya tiene (sin guardar nada aparte): verificar la cuenta,
 * equipos, plantilla, un técnico nombrado y dentro, jugadores y la licencia contratada. Con todos hechos, la guía se va.
 */
export function gettingStartedSteps(club: ClubDto): GettingStartedStep[] {
  const expired = club.teams.some((t) => t.license === 'Expired');
  return [
    {
      key: 'verify',
      title: 'Verifica la cuenta',
      detail: 'Abre el enlace que te mandamos al correo: así sabemos que el club es quien dice y lleva la insignia de verificado.',
      done: !!club.verifiedAt,
    },
    {
      key: 'teams',
      title: 'Añade tus equipos',
      detail: 'Los equipos del club que vas a llevar en Atilen, con su liga: de ahí salen el calendario, las actas y la licencia.',
      done: club.teams.length > 0,
    },
    {
      key: 'squad',
      title: 'Abre la plantilla',
      detail: 'Una por equipo y temporada: en ella trabaja el cuerpo técnico (fichas, agenda, convocatorias, actas y vídeos).',
      done: club.teams.some((t) => !!t.squadId),
    },
    {
      key: 'appoint',
      title: 'Nombra a un técnico',
      detail: 'Elige el equipo, su nombre y su rol: te damos un código de acceso para entregárselo.',
      done: club.appointments.length > 0,
    },
    {
      key: 'redeem',
      title: 'Que el técnico entre',
      detail: 'Con el código se da de alta en «Darme de alta» y entra en la plantilla. Lo ves en «Nombramientos» cuando lo ha usado.',
      done: club.appointments.some((a) => !!a.redeemedAt),
    },
    {
      key: 'players',
      title: 'Jugadores en la plantilla',
      detail: 'Los da de alta el cuerpo técnico, a mano o con las fichas que publica la federación; cada jugador entra después con el código o el enlace de su ficha.',
      done: club.teams.some((t) => t.activePlayers > 0),
    },
    {
      key: 'license',
      title: expired ? 'Renueva la licencia' : 'Contrata la licencia',
      detail: expired
        ? 'Ha caducado: renuévala para volver a ver los datos privados de tus equipos.'
        : 'La prueba es gratis y sin tarjeta; para seguir cuando acabe, contrata la licencia del club.',
      done: club.teams.length > 0 && club.teams.every((t) => t.license === 'Active'),
    },
  ];
}
