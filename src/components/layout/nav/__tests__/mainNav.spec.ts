import { describe, expect, it } from 'vitest';
import { buildNavLinks, isLinkActive, splitTabBar, tabBarAriaLabel, type NavAudience, type NavLink } from '@/components/layout/nav/mainNav';

const squadId = '55555555-5555-4555-8555-555555555555';
const audience = (overrides: Partial<NavAudience>): NavAudience => ({ account: null, admin: false, independent: false, playerSquadId: null, ...overrides });
const labels = (links: readonly NavLink[]) => links.map((link) => link.label);

/** La barra de abajo de quien navega: sus cuatro apartados y lo que va a «Más». */
const tabBarOf = (overrides: Partial<NavAudience>) => {
  const { tabs, more } = splitTabBar(buildNavLinks(audience(overrides)));
  return { tabs: labels(tabs), more: labels(more) };
};

describe('apartados principales', () => {
  it('la cabecera de cada cuenta lleva sus apartados en el orden de siempre', () => {
    expect(labels(buildNavLinks(audience({ account: 'club' })))).toEqual(['Mi club', 'Agenda', 'Pases', 'Taquilla', 'Equipos', 'Liga', 'Árbitros']);
    expect(labels(buildNavLinks(audience({ account: 'coach' })))).toEqual(['Mis plantillas', 'Agenda', 'Mis pases', 'Equipos', 'Liga', 'Árbitros']);
    expect(labels(buildNavLinks(audience({ account: 'player', playerSquadId: squadId })))).toEqual([
      'Mi panel', 'Mi plantilla', 'Partidos', 'Agenda', 'Mis jugadas', 'Seguimiento', 'Mis pases', 'Equipos', 'Liga', 'Árbitros',
    ]);
  });

  it('sin sesión, «Inicio» va solo en la barra de abajo: arriba ya está la marca', () => {
    const links = buildNavLinks(audience({}));
    expect(labels(links.filter((link) => !link.tabBarOnly))).toEqual(['Equipos', 'Liga', 'Árbitros']);
    expect(links[0]).toMatchObject({ label: 'Inicio', to: '/', tabBarOnly: true });
  });

  it('cada apartado lleva su icono', () => {
    const everyone = [
      audience({}),
      audience({ admin: true }),
      audience({ account: 'club' }),
      audience({ account: 'coach' }),
      audience({ account: 'coach', independent: true }),
      audience({ account: 'player', playerSquadId: squadId }),
      audience({ account: 'player', independent: true }),
    ].flatMap(buildNavLinks);
    expect(everyone.filter((link) => !link.icon)).toEqual([]);
  });
});

describe('barra de abajo: cuatro apartados y «Más»', () => {
  it('el club: su club, la agenda, los pases y la taquilla; lo público, en «Más»', () => {
    expect(tabBarOf({ account: 'club' })).toEqual({ tabs: ['Mi club', 'Agenda', 'Pases', 'Taquilla'], more: ['Equipos', 'Liga', 'Árbitros'] });
  });

  it('el técnico: «Mis pases» y «Árbitros» ceden su sitio a los equipos y la liga', () => {
    expect(tabBarOf({ account: 'coach' })).toEqual({ tabs: ['Mis plantillas', 'Agenda', 'Equipos', 'Liga'], more: ['Mis pases', 'Árbitros'] });
    expect(tabBarOf({ account: 'coach', independent: true }).tabs).toEqual(['Mi panel', 'Agenda', 'Equipos', 'Liga']);
  });

  it('el jugador con equipo: su panel, su plantilla, los partidos y la agenda', () => {
    expect(tabBarOf({ account: 'player', playerSquadId: squadId })).toEqual({
      tabs: ['Mi panel', 'Mi plantilla', 'Partidos', 'Agenda'],
      more: ['Mis jugadas', 'Seguimiento', 'Mis pases', 'Equipos', 'Liga', 'Árbitros'],
    });
  });

  it('el jugador sin equipo: sus herramientas propias primero', () => {
    expect(tabBarOf({ account: 'player', independent: true })).toEqual({
      tabs: ['Mi panel', 'Mis jugadas', 'Seguimiento', 'Equipos'],
      more: ['Mis pases', 'Liga', 'Árbitros'],
    });
  });

  it('sin sesión y el administrador caben enteros', () => {
    expect(tabBarOf({})).toEqual({ tabs: ['Inicio', 'Equipos', 'Liga', 'Árbitros'], more: [] });
    expect(tabBarOf({ admin: true })).toEqual({ tabs: ['Administración', 'Equipos', 'Liga', 'Árbitros'], more: [] });
  });

  it('los rótulos largos tienen uno corto para la barra', () => {
    const tabs = splitTabBar(buildNavLinks(audience({ account: 'player', playerSquadId: squadId }))).tabs;
    expect(tabs.map((link) => link.short ?? link.label)).toEqual(['Mi panel', 'Plantilla', 'Partidos', 'Agenda']);
  });
});

describe('nombre para el lector de pantalla en la barra', () => {
  it('el rótulo entero si lo que se ve va en él como palabra; si no, lo que se ve', () => {
    const named = (overrides: Partial<NavAudience>) => splitTabBar(buildNavLinks(audience(overrides))).tabs.map(tabBarAriaLabel);
    expect(named({ account: 'player', playerSquadId: squadId })).toEqual([undefined, 'Mi plantilla', undefined, undefined]);
    expect(named({ account: 'coach' })).toEqual(['Mis plantillas', undefined, undefined, undefined]);
    expect(named({ admin: true })).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('apartado activo', () => {
  const [, squad, matches] = buildNavLinks(audience({ account: 'player', playerSquadId: squadId }));

  it('los exactos solo con su ruta; el resto, también con las de dentro', () => {
    expect(isLinkActive(squad, `/plantillas/${squadId}`)).toBe(true);
    expect(isLinkActive(squad, `/plantillas/${squadId}/partidos`)).toBe(false);
    expect(isLinkActive(matches, `/plantillas/${squadId}/partidos/abc`)).toBe(true);
    expect(isLinkActive(matches, `/plantillas/${squadId}/partidos-viejos`)).toBe(false);
  });
});
