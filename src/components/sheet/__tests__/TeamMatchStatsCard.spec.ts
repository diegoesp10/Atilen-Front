import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { teamStatsApi } from '@/api/teamStats';
import TeamMatchStatsCard from '@/components/sheet/TeamMatchStatsCard.vue';
import type { MatchSheetDto, TeamMatchStatsDto } from '@/types/api';

const stats = (overrides: Partial<TeamMatchStatsDto> = {}): TeamMatchStatsDto => ({
  possessionPct: 55, cornersFor: 4, cornersAgainst: 2, shotsFor: 10, shotsAgainst: 6, shotsOnTargetFor: 5, shotsOnTargetAgainst: 2,
  offsidesFor: 1, offsidesAgainst: 3, foulsCommitted: 12, foulsReceived: 9, setPieceGoalsFor: 1, setPieceGoalsAgainst: 0,
  penaltiesFor: 0, penaltiesAgainst: 0, penaltyGoalsFor: 0, penaltyGoalsAgainst: 0, throwInsFor: 20, throwInsAgainst: 18,
  goalKicksFor: 7, goalKicksAgainst: 9, notes: null, version: 's.1', updatedAt: '2026-12-01T10:00:00Z', videoAnalyzer: null, fromVideoAt: null,
  ...overrides,
});

const render = (initial: TeamMatchStatsDto | null = stats()) => mount(TeamMatchStatsCard, {
  props: { squadId: 'squad-1', matchId: 'match-1', stats: initial, canEdit: true, teamName: 'Atilen CF', opponentName: 'Rival CF' },
});
const corners = (wrapper: ReturnType<typeof render>) => wrapper.find('input[aria-label="Córners: Atilen CF"]');
const button = (wrapper: ReturnType<typeof render>, text: string) => wrapper.findAll('button').find((b) => b.text().includes(text))!;

describe('datos del equipo: guardar sin pisar a otro técnico', () => {
  it('se guardan con la versión que se leyó', async () => {
    const record = vi.spyOn(teamStatsApi, 'record').mockResolvedValue(stats({ cornersFor: 6, version: 's.2' }));
    const wrapper = render();
    await corners(wrapper).setValue(6);

    await button(wrapper, 'Guardar datos del equipo').trigger('click');
    await flushPromises();

    expect(record.mock.calls[0][2]).toMatchObject({ cornersFor: 6, baseVersion: 's.1' });
    expect(wrapper.text()).toContain('Datos del equipo guardados.');
  });

  it('si otro los guardó mientras tanto, enseña lo que difiere y «Quedarme con lo mío» guarda sobre su versión', async () => {
    const record = vi.spyOn(teamStatsApi, 'record')
      .mockRejectedValueOnce(new ApiError(409, { status: 409, title: 'Conflicto', code: 'team_stats.changed_meanwhile' }))
      .mockResolvedValueOnce(stats({ cornersFor: 6, shotsFor: 12, version: 's.3' }));
    vi.spyOn(api.squads, 'sheet').mockResolvedValue({ teamStats: stats({ cornersFor: 5, shotsFor: 12, version: 's.2' }) } as MatchSheetDto);
    const wrapper = render();
    await corners(wrapper).setValue(6);

    await button(wrapper, 'Guardar datos del equipo').trigger('click');
    await flushPromises();

    const alert = wrapper.findAll('[role="alert"]').find((a) => a.text().includes('Mientras tanto'))!;
    expect(alert.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))).toEqual([['Córners: Atilen CF', '6', '5'], ['Tiros: Atilen CF', '10', '12']]);
    expect(button(wrapper, 'Guardar datos del equipo').attributes('disabled')).toBeDefined();

    await button(wrapper, 'Quedarme con lo mío').trigger('click');
    await button(wrapper, 'Guardar datos del equipo').trigger('click');
    await flushPromises();

    expect(record.mock.calls[1][2]).toMatchObject({ cornersFor: 6, shotsFor: 10, baseVersion: 's.2' });
  });

  it('«Usar lo guardado» descarta lo escrito aquí', async () => {
    vi.spyOn(teamStatsApi, 'record').mockRejectedValueOnce(new ApiError(409, { status: 409, title: 'Conflicto', code: 'team_stats.changed_meanwhile' }));
    vi.spyOn(api.squads, 'sheet').mockResolvedValue({ teamStats: stats({ cornersFor: 5, version: 's.2' }) } as MatchSheetDto);
    const wrapper = render();
    await corners(wrapper).setValue(6);
    await button(wrapper, 'Guardar datos del equipo').trigger('click');
    await flushPromises();

    await button(wrapper, 'Usar lo guardado').trigger('click');

    expect((corners(wrapper).element as HTMLInputElement).value).toBe('5');
    expect(wrapper.text()).not.toContain('Mientras tanto');
  });

  it('lo escrito sin guardar no se pierde porque llegue otra copia de lo guardado', async () => {
    const wrapper = render();
    await corners(wrapper).setValue(6);

    await wrapper.setProps({ stats: stats() });

    expect((corners(wrapper).element as HTMLInputElement).value).toBe('6');
    expect(wrapper.text()).not.toContain('Mientras tanto');
  });
});
