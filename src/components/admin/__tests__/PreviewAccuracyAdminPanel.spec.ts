import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PreviewAccuracyAdminPanel from '@/components/admin/PreviewAccuracyAdminPanel.vue';
import { adminApi } from '@/api/admin';
import type { JobDto, PreviewAccuracyLeagueStatusDto, PreviewAccuracyStatusDto, PreviewTallyDto } from '@/types/api';

vi.mock('@/api/admin', () => ({ adminApi: { previewAccuracy: vi.fn(), run: vi.fn() } }));

const tally = (matches: number, hits: number, exactScores = 0): PreviewTallyDto => ({
  matches,
  hits,
  misses: matches - hits,
  exactScores,
  homeWins: 0,
  draws: 0,
});

const job = (over: Partial<JobDto> = {}): JobDto => ({
  name: 'preview-accuracy',
  title: 'Aciertos de la previa',
  description: '',
  intervalMinutes: 360,
  enabled: true,
  running: false,
  nextRunAt: '2026-12-07T18:00:00Z',
  progress: null,
  lastRun: {
    id: 'r1',
    job: 'preview-accuracy',
    manual: false,
    status: 'succeeded',
    startedAt: '2026-12-07T11:00:00Z',
    finishedAt: '2026-12-07T11:00:02Z',
    summary: '8 nuevos: 1ª AsturFútbol J14 (8 partidos)',
    errors: [],
    requests: 0,
    scope: null,
  },
  pause: null,
  ...over,
});

const league: PreviewAccuracyLeagueStatusDto = {
  competitionId: 'c1',
  name: '1ª AsturFútbol',
  territory: { id: 't1', name: 'Asturias', kind: 'Regional' },
  tally: tally(20, 11, 2),
  lastMatchday: 14,
  updatedAt: '2026-12-07T11:00:02Z',
  pending: 3,
  matchdays: [
    { matchday: 15, tally: tally(0, 0), updatedAt: null, pending: 3 },
    { matchday: 14, tally: tally(8, 5, 1), updatedAt: '2026-12-07T11:00:02Z', pending: 0 },
  ],
};

const status = (over: Partial<PreviewAccuracyStatusDto> = {}): PreviewAccuracyStatusDto => ({
  seasonLabel: '2026/2027',
  total: tally(20, 11, 2),
  updatedAt: '2026-12-07T11:00:02Z',
  pending: 3,
  leagues: [league],
  job: job(),
  ...over,
});

async function open(value: PreviewAccuracyStatusDto) {
  vi.mocked(adminApi.previewAccuracy).mockResolvedValue(value);
  const wrapper = mount(PreviewAccuracyAdminPanel, { props: { token: 't' } });
  await flushPromises();
  return wrapper;
}

describe('pestaña «Aciertos de la previa» de la administración', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => vi.useRealTimers());

  it('enseña lo contado, lo que falta y la última pasada del trabajo', async () => {
    const wrapper = await open(status());

    expect(adminApi.previewAccuracy).toHaveBeenCalledWith('t', false);
    expect(wrapper.text()).toContain('3 partidos por contar');
    expect(wrapper.text()).toContain('2026/2027');
    expect(wrapper.text()).toContain('55 %');
    expect(wrapper.text()).toContain('11 de 20 partidos');
    expect(wrapper.text()).toContain('8 nuevos: 1ª AsturFútbol J14 (8 partidos)');
    expect(wrapper.text()).toContain('1ª AsturFútbol');
    expect(wrapper.text()).toContain('J14');
  });

  it('al pulsar una liga la enseña jornada a jornada', async () => {
    const wrapper = await open(status());
    const toggle = wrapper.get('button[aria-controls="preview-days-c1"]');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('#preview-days-c1').exists()).toBe(false);

    await toggle.trigger('click');

    expect(toggle.attributes('aria-expanded')).toBe('true');
    const days = wrapper.get('#preview-days-c1');
    expect(days.findAll('li')).toHaveLength(2);
    expect(days.text()).toContain('J15');
    expect(days.text()).toContain('Sin contar todavía');
    expect(days.text()).toContain('5/8');
    expect(days.text()).toContain('1 exacto');
  });

  it('con todo contado dice que está al día', async () => {
    const wrapper = await open(status({ pending: 0, leagues: [{ ...league, pending: 0, matchdays: [league.matchdays[1]] }] }));

    expect(wrapper.text()).toContain('Al día');
    expect(wrapper.text()).toContain('Todo lo jugado está contado');
  });

  it('«Recalcular ahora» lanza el trabajo y se recarga sola mientras calcula', async () => {
    const wrapper = await open(status());
    vi.mocked(adminApi.run).mockResolvedValue(job({ running: true }));
    vi.mocked(adminApi.previewAccuracy).mockResolvedValue(status({ job: job({ running: true, progress: { current: '1ª AsturFútbol 2026/2027', done: 1, total: 4 } }) }));

    const launch = wrapper.findAll('button').find((b) => b.text().includes('Recalcular ahora'));
    await launch!.trigger('click');
    await flushPromises();
    expect(adminApi.run).toHaveBeenCalledWith('t', 'preview-accuracy');
    expect(wrapper.text()).toContain('Recalculando');

    await vi.advanceTimersByTimeAsync(1_000);
    await flushPromises();
    expect(adminApi.previewAccuracy).toHaveBeenLastCalledWith('t', true);
    expect(wrapper.text()).toContain('Calculando');
    expect(wrapper.text()).toContain('1ª AsturFútbol 2026/2027');
    expect(wrapper.text()).toContain('1/4');

    await wrapper.findAll('button').find((b) => b.text().includes('verlo en directo'))!.trigger('click');
    expect(wrapper.emitted('live')).toHaveLength(1);
  });

  it('sin ligas con partidos jugados lo dice', async () => {
    const wrapper = await open(status({ leagues: [], pending: 0, total: tally(0, 0), updatedAt: null }));

    expect(wrapper.text()).toContain('Ninguna liga tiene todavía partidos jugados');
    expect(wrapper.text()).toContain('Aún no hay nada contado');
  });

  it('la sesión caducada avisa para volver a entrar', async () => {
    const { ApiError } = await import('@/api/http');
    vi.mocked(adminApi.previewAccuracy).mockRejectedValue(new ApiError(401, { title: 'Sin sesión' }));
    const wrapper = mount(PreviewAccuracyAdminPanel, { props: { token: 't' } });
    await flushPromises();

    expect(wrapper.emitted('unauthorized')).toHaveLength(1);
  });
});
