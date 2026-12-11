// Los apartados principales de cada cuenta: los mismos en el menú de la cabecera (escritorio) y en la barra de abajo
// (móvil y tablet), que enseña cuatro y deja el resto en «Más». Aquí solo hay datos y reglas, sin Vue ni stores, para
// que se puedan probar sueltas; useMainNav los saca de la sesión.

export interface NavLink {
  to: string;
  label: string;
  /** Su icono de Font Awesome (registrado en src/icons.ts), en la barra de abajo y en «Más». */
  icon: string;
  /** El rótulo en la barra de abajo, donde cada hueco mide un quinto de la pantalla. */
  short?: string;
  /** Solo se marca activo con la ruta exacta (para rutas que son prefijo de otras). */
  exact?: boolean;
  /** Cede su sitio en la barra de abajo: si no caben todos, es de los primeros en ir a «Más». */
  secondary?: boolean;
  /** Solo en la barra de abajo: el «Inicio» de quien no tiene panel propio (arriba ya lleva ahí la marca). */
  tabBarOnly?: boolean;
}

export type NavAccount = 'club' | 'coach' | 'player';

/** Quién navega: una cuenta (y cuál), la sesión de administrador o nadie. */
export interface NavAudience {
  account: NavAccount | null;
  admin: boolean;
  /** Sin club: el técnico sin plantillas o el jugador sin equipo. */
  independent: boolean;
  /** La plantilla del jugador, si tiene equipo. */
  playerSquadId: string | null;
}

/** Huecos de la barra de abajo para apartados; el quinto es siempre «Más». */
export const TAB_BAR_SLOTS = 4;

const HOME = { to: '/', icon: 'house', exact: true } as const;

/** Los apartados de quien navega, en el orden de la cabecera. */
export function buildNavLinks({ account, admin, independent, playerSquadId }: NavAudience): NavLink[] {
  const links: NavLink[] = [];

  if (admin && !account) links.push({ to: '/jobs', label: 'Administración', short: 'Admin', icon: 'toolbox' });
  else if (!account) links.push({ ...HOME, label: 'Inicio', tabBarOnly: true });

  // El técnico sin club no tiene plantillas: su página principal es su panel.
  if (account === 'coach') links.push(independent ? { ...HOME, label: 'Mi panel' } : { ...HOME, label: 'Mis plantillas', short: 'Plantillas' });
  if (account === 'club') links.push({ ...HOME, label: 'Mi club' });

  if (account === 'player') {
    links.push({ ...HOME, label: 'Mi panel' });
    if (playerSquadId) {
      links.push(
        { to: `/plantillas/${playerSquadId}`, label: 'Mi plantilla', short: 'Plantilla', icon: 'people-group', exact: true },
        { to: `/plantillas/${playerSquadId}/partidos`, label: 'Partidos', icon: 'futbol' },
        // La agenda de su plantilla (el calendario, con «Lo próximo», y sus convocatorias de partido, en pestañas).
        { to: '/mi-agenda', label: 'Agenda', icon: 'calendar-days' },
      );
    }
  }

  // Herramientas propias, con club o sin él: el técnico, su Agenda (calendario, biblioteca, jugadas y seguimiento, en
  // pestañas); el jugador, sus jugadas y su seguimiento.
  if (account === 'coach') links.push({ to: '/agenda', label: 'Agenda', icon: 'calendar-days' });
  if (account === 'player') {
    links.push({ to: '/mis-jugadas', label: 'Mis jugadas', short: 'Jugadas', icon: 'film' }, { to: '/seguimiento', label: 'Seguimiento', icon: 'star' });
  }

  // Pases por partido: el club gestiona solicitudes, precios y ventas; el resto de cuentas, los que ha canjeado. La
  // taquilla (asistentes y entradas de sus partidos) y la agenda de todos sus equipos son solo del club.
  if (account === 'club') {
    links.push(
      { to: '/club/agenda', label: 'Agenda', icon: 'calendar-days' },
      { to: '/club/pases', label: 'Pases', icon: 'key' },
      { to: '/club/taquilla', label: 'Taquilla', icon: 'ticket' },
    );
  } else if (account) {
    links.push({ to: '/mis-pases', label: 'Mis pases', short: 'Pases', icon: 'key', secondary: true });
  }

  links.push(
    { to: '/equipos', label: 'Equipos', icon: 'shield-halved' },
    { to: '/liga', label: 'Liga', icon: 'trophy' },
    { to: '/arbitros', label: 'Árbitros', icon: 'flag', secondary: true },
  );
  return links;
}

/**
 * El nombre del apartado en la barra de abajo para el lector de pantalla, si no es el rótulo que se ve: el entero
 * («Mis plantillas» donde se lee «Plantillas»), solo cuando lo que se ve va en él como palabra (WCAG 2.5.3). Si no
 * («Admin»), lo que se ve.
 */
export function tabBarAriaLabel(link: NavLink): string | undefined {
  if (!link.short) return undefined;
  const words = link.label.toLocaleLowerCase('es').split(/\s+/);
  return words.includes(link.short.toLocaleLowerCase('es')) ? link.label : undefined;
}

/** Si el apartado es la página abierta (o una de las suyas, salvo los exactos). */
export function isLinkActive(link: NavLink, path: string): boolean {
  return link.exact ? path === link.to : path === link.to || path.startsWith(`${link.to}/`);
}

/**
 * El reparto de la barra de abajo: los `slots` primeros apartados (los secundarios, al final de la cola) van a la
 * barra y el resto a «Más». Cada grupo conserva el orden de la cabecera.
 */
export function splitTabBar(links: readonly NavLink[], slots = TAB_BAR_SLOTS): { tabs: NavLink[]; more: NavLink[] } {
  // sort es estable: entre los del mismo peso manda el orden de la cabecera.
  const chosen = new Set([...links].sort((a, b) => Number(!!a.secondary) - Number(!!b.secondary)).slice(0, slots));
  return { tabs: links.filter((link) => chosen.has(link)), more: links.filter((link) => !chosen.has(link)) };
}
