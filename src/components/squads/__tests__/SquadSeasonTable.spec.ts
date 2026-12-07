import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import SquadSeasonTable from '@/components/squads/SquadSeasonTable.vue';
import { squadSummary } from '@/test/factories';
import type { Position, SquadPlayerStatus, SquadSeasonRowDto, SquadSeasonTableDto } from '@/types/api';

const Page = defineComponent({ render: () => null });

function row(id: string, fullName: string, position: Position | null, status: SquadPlayerStatus = 'Active'): SquadSeasonRowDto {
  return {
    player: { id, fullName, position, shirtNumber: null, source: 'PublishedRoster', linked: false, linkedPlayerName: null, status, injury: null, inviteCode: null, photoUrl: null },
    matches: 3,
    starts: 3,
    minutes: 270,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    fouls: 0,
    averageRating: null,
    fromInternal: 3,
    fromOfficial: 0,
  };
}

const table = (rows: SquadSeasonRowDto[]): SquadSeasonTableDto => ({
  squad: squadSummary({ id: 'squad-1' }),
  teamMatchesPlayed: 3,
  internalSheets: 3,
  officialSheets: 3,
  rows,
});

function mountTable(revision = 0) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/plantillas/:squadId/jugadores/:squadPlayerId', name: 'squad-player', component: Page },
    ],
  });
  return mount(SquadSeasonTable, { props: { squadId: 'squad-1', revision }, global: { plugins: [router] } });
}

// Los grupos por posición: «PORTEROS · 1», «DEFENSAS · 1»...
const groupLabels = (wrapper: ReturnType<typeof mountTable>) =>
  wrapper.findAll('tbody td[colspan]').map((td) => td.text().replace(/\s+/g, ' ').trim());

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('tabla de la temporada, al día con las fichas', () => {
  it('al cambiar la posición en las fichas, el jugador pasa a su grupo nuevo sin recargar ni enseñar el spinner', async () => {
    localStorage.setItem('tt.group.squad-season', '1');
    const before = table([row('p1', 'Aldo Fabián', 'Defender'), row('p2', 'Alfonso Rueda', 'Goalkeeper')]);
    const after = table([row('p1', 'Aldo Fabián', 'Midfielder'), row('p2', 'Alfonso Rueda', 'Goalkeeper')]);
    const seasonTable = vi.spyOn(api.squads, 'seasonTable').mockResolvedValueOnce(before);
    const wrapper = mountTable();
    await flushPromises();
    expect(groupLabels(wrapper)).toEqual(['Porteros · 1', 'Defensas · 1']);

    let resolve!: (value: SquadSeasonTableDto) => void;
    seasonTable.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await wrapper.setProps({ revision: 1 });

    // Mientras llega la nueva, la tabla sigue a la vista.
    expect(wrapper.find('table').exists()).toBe(true);
    expect(seasonTable).toHaveBeenLastCalledWith('squad-1', true);

    resolve(after);
    await flushPromises();
    expect(groupLabels(wrapper)).toEqual(['Porteros · 1', 'Centrocampistas · 1']);
  });

  it('el que causa baja pasa al grupo «De baja» con lo que jugó', async () => {
    localStorage.setItem('tt.group.squad-season', '1');
    const seasonTable = vi.spyOn(api.squads, 'seasonTable')
      .mockResolvedValueOnce(table([row('p1', 'Aldo Fabián', 'Defender'), row('p2', 'Germán García', 'Defender')]))
      .mockResolvedValueOnce(table([row('p1', 'Aldo Fabián', 'Defender'), row('p2', 'Germán García', 'Defender', 'Left')]));
    const wrapper = mountTable();
    await flushPromises();
    expect(groupLabels(wrapper)).toEqual(['Defensas · 2']);

    await wrapper.setProps({ revision: 1 });
    await flushPromises();

    expect(seasonTable).toHaveBeenCalledTimes(2);
    expect(groupLabels(wrapper)).toEqual(['Defensas · 1', 'De baja · 1']);
  });

  it('si la recarga falla, se queda la tabla que se veía, sin error', async () => {
    vi.spyOn(api.squads, 'seasonTable')
      .mockResolvedValueOnce(table([row('p1', 'Aldo Fabián', 'Defender')]))
      .mockRejectedValueOnce(new Error('sin conexión'));
    const wrapper = mountTable();
    await flushPromises();

    await wrapper.setProps({ revision: 1 });
    await flushPromises();

    expect(wrapper.text()).toContain('Aldo Fabián');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });
});
