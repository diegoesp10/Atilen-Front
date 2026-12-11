import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import PreviewAccuracyCard from '@/components/league/PreviewAccuracyCard.vue';
import SearchSelect from '@/components/ui/SearchSelect.vue';
import { clubAccount, clubTeam, coachAccount, storeSession } from '@/test/factories';
import type { PreviewAccuracyDto, PreviewCheckDto, PreviewTallyDto, PreviewTeamAccuracyDto, TeamRefDto } from '@/types/api';

enableAutoUnmount(afterEach);

const tally = (matches: number, hits: number, exactScores = 0): PreviewTallyDto => ({ matches, hits, misses: matches - hits, exactScores, homeWins: 0, draws: 0 });
const ref = (id: string, name: string): TeamRefDto => ({ id, name, shortName: name.slice(0, 3).toUpperCase(), crestUrl: null });

const vallobin = ref('t-val', 'CD Vallobín');
const filial = ref('t-fil', 'CD Vallobín B');
const pumarin = ref('t-pum', 'Pumarín CF');
const covadonga = ref('t-cov', 'CD Covadonga');

const check = (matchday: number, home: TeamRefDto, away: TeamRefDto, homeGoals: number, awayGoals: number, over: Partial<PreviewCheckDto> = {}): PreviewCheckDto => ({
  matchId: `m-${matchday}-${home.id}`,
  matchday,
  kickoffAt: `2026-10-${String(matchday).padStart(2, '0')}T16:00:00Z`,
  homeTeam: home,
  awayTeam: away,
  homeGoals,
  awayGoals,
  pick: 'Home',
  pickProbability: 0.55,
  mostLikelyScore: '1-0',
  hit: homeGoals > awayGoals,
  exactScore: false,
  ...over,
});

const first: PreviewTeamAccuracyDto = {
  team: vallobin,
  competitionId: 'c-1',
  competitionName: '1ª AsturFútbol',
  tally: tally(2, 1),
  matches: [
    // J1, en casa: daba su victoria y ganó. J2, fuera: daba la victoria del local (su derrota) y ganó él.
    check(1, vallobin, pumarin, 2, 1),
    check(2, covadonga, vallobin, 0, 1),
  ],
};
const second: PreviewTeamAccuracyDto = {
  team: filial,
  competitionId: 'c-2',
  competitionName: '2ª AsturFútbol',
  tally: tally(1, 1, 1),
  matches: [check(1, filial, covadonga, 1, 0, { exactScore: true })],
};

const accuracy = (teams: PreviewTeamAccuracyDto[]): PreviewAccuracyDto => ({
  seasonLabel: '2026/2027',
  total: tally(1154, 599, 120),
  leagues: [],
  matchdays: [],
  confidence: [],
  competition: null,
  teams,
});

const mountCard = (props: { showcase?: boolean } = {}) =>
  mount(PreviewAccuracyCard, { props, global: { stubs: { RouterLink: { props: ['to'], template: '<a :data-to="JSON.stringify(to)"><slot /></a>' } } } });

describe('tarjeta «Aciertos de la previa»', () => {
  it('en el panel del club enseña los de sus equipos, jornada a jornada y vistos por el equipo, no los de todas las ligas', async () => {
    storeSession({ account: clubAccount([clubTeam({ teamId: 't-val' }), clubTeam({ teamId: 't-fil' })]) });
    const get = vi.spyOn(api.stats, 'previewAccuracy').mockResolvedValue(accuracy([first, second]));

    const wrapper = mountCard();
    await flushPromises();

    expect(get).toHaveBeenCalledWith(null, null, ['t-val', 't-fil']);
    expect(wrapper.text()).not.toContain('Siempre el local');
    expect(wrapper.text()).toContain('1ª AsturFútbol · 2 partidos jugados · temporada 2026/2027');
    expect(wrapper.text()).toContain('50 %');
    // Una casilla por jornada y la lista con el último partido primero.
    expect(wrapper.findAll('ol li')).toHaveLength(2);
    const rows = wrapper.findAll('ul li');
    expect(rows[0].text()).toContain('vs CD Covadonga');
    expect(rows[0].text()).toContain('Fuera');
    expect(rows[0].text()).toContain('La previa: Derrota (55 %)');
    expect(rows[0].text()).toContain('Falló');
    expect(rows[1].text()).toContain('La previa: Victoria (55 %)');
    expect(rows[1].text()).toContain('Acertó');
    expect(wrapper.find('a[data-to*="c-1"]').exists()).toBe(true);

    // El club elige el equipo en un selector con todos los suyos.
    const select = wrapper.getComponent(SearchSelect);
    expect(select.props('modelValue')).toBe('t-val:c-1');
    expect(select.props('options').map((o) => o.label)).toEqual(['CD Vallobín', 'CD Vallobín B']);
    select.vm.$emit('update:modelValue', 't-fil:c-2');
    await flushPromises();
    expect(wrapper.text()).toContain('2ª AsturFútbol · 1 partido jugado');
    expect(wrapper.text()).toContain('Exacto');
    expect(wrapper.find('a[data-to*="c-2"]').exists()).toBe(true);
  });

  it('el club ve en el selector también los equipos que aún no han jugado, y al elegir uno lo dice', async () => {
    storeSession({ account: clubAccount([clubTeam({ teamId: 't-val', teamName: 'CD Vallobín' }), clubTeam({ teamId: 't-cad', teamName: 'CD Vallobín Cadete', competitionId: 'c-9', competitionName: 'Cadete' })]) });
    vi.spyOn(api.stats, 'previewAccuracy').mockResolvedValue(accuracy([first]));

    const wrapper = mountCard();
    await flushPromises();

    // Uno solo con partidos: el selector sale igual, para saber de qué equipo son.
    const select = wrapper.getComponent(SearchSelect);
    expect(select.props('options')).toEqual([
      expect.objectContaining({ value: 't-val:c-1', label: 'CD Vallobín', hint: '1ª AsturFútbol' }),
      expect.objectContaining({ value: 't-cad:c-9', label: 'CD Vallobín Cadete', hint: 'sin partidos jugados' }),
    ]);
    expect(wrapper.text()).toContain('2 partidos jugados');

    select.vm.$emit('update:modelValue', 't-cad:c-9');
    await flushPromises();
    expect(wrapper.text()).toContain('CD Vallobín Cadete todavía no tiene partidos jugados en la temporada 2026/2027');
  });

  it('si sus equipos aún no han jugado lo dice, sin enseñar lo de todas las ligas', async () => {
    storeSession({ account: coachAccount() });
    vi.spyOn(api.stats, 'previewAccuracy').mockResolvedValue(accuracy([]));

    const wrapper = mountCard();
    await flushPromises();

    expect(wrapper.text()).toContain('Tu equipo todavía no tiene partidos jugados en la temporada 2026/2027');
    expect(wrapper.text()).not.toContain('599 de 1154');
  });

  it('en la portada sigue enseñando todas las ligas', async () => {
    storeSession({ account: clubAccount([clubTeam({ teamId: 't-val' })]) });
    const get = vi.spyOn(api.stats, 'previewAccuracy').mockResolvedValue(accuracy([]));

    const wrapper = mountCard({ showcase: true });
    await flushPromises();

    expect(get).toHaveBeenCalledWith(null, null, []);
    expect(wrapper.text()).toContain('Siempre el local');
    expect(wrapper.text()).toContain('52 %');
  });
});
