import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { clubAccount, storeSession } from '@/test/factories';
import type { ClubHighlightPlayerDto, ClubHighlightsDto, HighlightDto } from '@/types/highlights';
import ClubHighlightsView from '@/views/club/ClubHighlightsView.vue';

// «Jugadas destacadas» del club (/club/jugadas): sin ninguna jugada en todo el club sale el vacío con lo que hay que hacer,
// no una fila «Ninguna jugada» por jugador (06-12-2026).

const player = (name: string, highlights: HighlightDto[] = []): ClubHighlightPlayerDto => ({
  playerId: crypto.randomUUID(),
  name,
  position: null,
  inClub: true,
  covered: highlights.length,
  highlights,
});

const club = (players: ClubHighlightPlayerDto[]): ClubHighlightsDto => ({
  perPlayer: 10,
  covered: players.reduce((sum, p) => sum + p.covered, 0),
  teams: [{ teamId: crypto.randomUUID(), teamName: 'CD Vallobín', players }],
  former: [],
});

async function open(data: ClubHighlightsDto) {
  storeSession({ account: clubAccount() });
  vi.spyOn(api.highlights, 'club').mockResolvedValue(data);
  const wrapper = mount(ClubHighlightsView, { global: { stubs: { PageHeader: true, RouterLink: true, TeamName: true } } });
  await flushPromises();
  await flushPromises();
  return wrapper;
}

describe('jugadas del club', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('sin ninguna jugada dice «Aún no hay jugadas» y cómo se guardan, sin error ni filas vacías', async () => {
    const wrapper = await open(club([player('Pelayo Fernández'), player('Iyán Suárez')]));

    expect(wrapper.text()).toContain('Aún no hay jugadas');
    expect(wrapper.text()).toContain('«Guardar como jugada»');
    expect(wrapper.text()).toContain('Lo que cubre el club');
    expect(wrapper.text()).not.toContain('Pelayo Fernández');
    expect(wrapper.text()).not.toContain('Ninguna jugada');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('con alguna jugada salen los jugadores de cada equipo', async () => {
    const play = { id: crypto.randomUUID(), title: 'Gol de cabeza', kind: 'Goal', origin: 'Manual', players: [] } as unknown as HighlightDto;

    const wrapper = await open(club([player('Pelayo Fernández', [play]), player('Iyán Suárez')]));

    expect(wrapper.text()).not.toContain('Aún no hay jugadas');
    expect(wrapper.text()).toContain('Pelayo Fernández');
    expect(wrapper.text()).toContain('1 jugada');
    expect(wrapper.text()).toContain('Ninguna jugada');
  });
});
