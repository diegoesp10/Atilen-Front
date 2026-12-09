import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import ExportAttendanceModal from '@/components/attendance/ExportAttendanceModal.vue';
import * as exportFile from '@/components/attendance/exportFile';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { attendanceTeam, match, matchAttendance, team } from '@/test/factories';
import type { ClubAttendanceTeamDto, MatchAttendanceDto } from '@/types/attendance';

const first = attendanceTeam({ teamName: 'CD Vallobín' });
const filial = attendanceTeam({ teamName: 'CD Vallobín B', shortName: 'VAL B', competitionName: null });
const game = (teamId: string, rival: string, kickoffAt: string, revenueCents: number) =>
  matchAttendance({
    teamId,
    teamName: teamId === first.teamId ? first.teamName : filial.teamName,
    match: match({ homeTeam: team({ name: 'CD Vallobín' }), awayTeam: team({ name: rival }), kickoffAt, status: 'Played', homeGoals: 1, awayGoals: 0 }),
    revenueCents,
  });
const titanico = game(first.teamId, 'Real Titánico', '2026-10-04T16:00:00Z', 100_000);
const lealtad = game(first.teamId, 'CD Lealtad', '2026-10-18T16:00:00Z', 150_000);
const filialGame = game(filial.teamId, 'UD Llanera B', '2026-10-25T10:00:00Z', 20_000);

type Props = { teams?: ClubAttendanceTeamDto[]; matches?: MatchAttendanceDto[]; teamId?: string | null; preferredId?: string | null };
const mountModal = ({ teams = [first, filial], matches = [titanico, lealtad, filialGame], teamId = first.teamId, preferredId = null }: Props = {}) =>
  mount(ExportAttendanceModal, {
    props: { open: false, teams, matches, teamId, seasonLabel: '2026-27', preferredId },
    attachTo: document.body,
  });

// La ventana va al body: se busca ahí.
const modal = () => document.body;
const rows = () => [...modal().querySelectorAll('tbody tr')];
const checked = () => rows().filter((r) => r.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).length;
const exportButton = () => [...modal().querySelectorAll('button')].find((b) => b.textContent?.includes('Exportar'))!;

async function open(wrapper: ReturnType<typeof mountModal>) {
  await wrapper.setProps({ open: true });
  await flushPromises();
}

describe('exportar la taquilla', () => {
  let exportSpy: ReturnType<typeof vi.spyOn>;
  let saveSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    exportSpy = vi.spyOn(api.attendance, 'export').mockResolvedValue(new Blob(['x']));
    saveSpy = vi.spyOn(exportFile, 'saveFile').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('sale con el equipo de la página y todos sus partidos marcados, con los totales al pie', async () => {
    const wrapper = mountModal();
    await open(wrapper);

    expect(rows()).toHaveLength(2);
    expect(checked()).toBe(2);
    expect(modal().querySelector('tfoot')!.textContent).toMatch(/2500,00\s€/);
    expect(exportButton().textContent).toContain('Exportar 2 partidos');
    expect(modal().textContent).toContain('Taquilla CD Vallobín 2026-27.xlsx');
  });

  it('con un partido elegido en la página, sale marcado solo él', async () => {
    const wrapper = mountModal({ preferredId: lealtad.matchId });
    await open(wrapper);

    expect(checked()).toBe(1);
    expect(modal().querySelector('tfoot')!.textContent).toMatch(/1500,00\s€/);
    expect(modal().textContent).toContain('Taquilla CD Vallobín - CD Lealtad 18-10-2026.xlsx');
  });

  it('todos marcados piden la temporada entera del equipo, en Excel', async () => {
    const wrapper = mountModal();
    await open(wrapper);
    exportButton().click();
    await flushPromises();

    expect(exportSpy).toHaveBeenCalledWith('xlsx', first.teamId, null);
    expect(saveSpy).toHaveBeenCalledWith(expect.any(Blob), 'xlsx', 'Taquilla CD Vallobín 2026-27.xlsx');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('al quitar uno pide solo los marcados, y en CSV si se elige', async () => {
    const wrapper = mountModal();
    await open(wrapper);
    (rows()[0] as HTMLElement).click();
    [...modal().querySelectorAll('button')].find((b) => b.textContent?.trim() === 'CSV')!.click();
    await flushPromises();
    exportButton().click();
    await flushPromises();

    expect(exportSpy).toHaveBeenCalledTimes(1);
    const [format, teamId, ids] = exportSpy.mock.calls[0]!;
    expect([format, teamId]).toEqual(['csv', first.teamId]);
    expect(ids).toHaveLength(1);
    expect(saveSpy.mock.calls[0]![2]).toMatch(/^Taquilla CD Vallobín - .+\.csv$/);
  });

  it('sin ninguno marcado no deja exportar', async () => {
    const wrapper = mountModal();
    await open(wrapper);
    [...modal().querySelectorAll('button')].find((b) => b.textContent?.includes('Quitar todos'))!.click();
    await flushPromises();

    expect(checked()).toBe(0);
    expect(exportButton().disabled).toBe(true);
  });

  it('con varios equipos se elige el equipo o todo el club, y entonces cada partido dice de cuál es', async () => {
    const wrapper = mountModal();
    await open(wrapper);
    const select = wrapper.findComponent(SearchSelect);
    expect(select.props('options').map((o: { label: string; hint?: string }) => `${o.label} (${o.hint})`)).toEqual([
      'Todo el club (3 con taquilla)',
      'CD Vallobín (2 con taquilla)',
      'CD Vallobín B (1 con taquilla)',
    ]);

    select.vm.$emit('update:modelValue', '');
    await flushPromises();

    expect(rows()).toHaveLength(3);
    expect(checked()).toBe(3);
    expect(modal().querySelector('thead')!.textContent).toContain('Equipo');
    exportButton().click();
    await flushPromises();
    expect(exportSpy).toHaveBeenCalledWith('xlsx', null, null);
  });

  it('con un solo equipo no hay desplegable de equipo', async () => {
    const wrapper = mountModal({ teams: [first], matches: [titanico, lealtad] });
    await open(wrapper);

    expect(wrapper.findComponent(SearchSelect).exists()).toBe(false);
    expect(modal().querySelector('thead')!.textContent).not.toContain('Equipo');
  });

  it('un equipo sin taquilla apuntada lo dice en vez de la tabla', async () => {
    const wrapper = mountModal({ teamId: filial.teamId, matches: [titanico] });
    await open(wrapper);

    expect(modal().querySelector('table')).toBeNull();
    expect(modal().textContent).toContain('CD Vallobín B no tiene partidos con la taquilla apuntada');
    expect(exportButton().disabled).toBe(true);
  });

  it('si la API falla, lo dice y no se cierra', async () => {
    exportSpy.mockRejectedValue(new Error('Sin conexión'));
    const wrapper = mountModal();
    await open(wrapper);
    exportButton().click();
    await flushPromises();

    expect(wrapper.emitted('close')).toBeUndefined();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(modal().querySelector('[role="alert"]')?.textContent ?? modal().textContent).toMatch(/conexión|error/i);
  });
});
