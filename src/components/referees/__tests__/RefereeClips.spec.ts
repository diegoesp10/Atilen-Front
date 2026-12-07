import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import MatchOfficialsPanel from '@/components/referees/MatchOfficialsPanel.vue';
import RefereeClipList from '@/components/referees/RefereeClipList.vue';
import { isRefereeClipPreparing, refereeClipCaption, refereeClipDraft } from '@/components/referees/refereeClips';
import { confirmState, settleConfirm } from '@/composables/useConfirm';
import { clubAccount, storeSession } from '@/test/factories';
import type { MatchOfficialsDto, RefereeClipDto, RefereeClipRequest, TeamRatingDto } from '@/types/api';

// La ventana de recorte (vídeo, reproductor y tramo) tiene sus propias piezas probadas: aquí basta con lo que devuelve.
const request: RefereeClipRequest = {
  videoId: 'video-home',
  startSeconds: 1200,
  endSeconds: 1212.5,
  verdict: 'Wrong',
  call: 'Penalty',
  minute: 34,
  note: 'El defensa toca balón antes',
};
vi.mock('@/components/referees/RefereeClipCutModal.vue', () => ({
  __esModule: true,
  default: defineComponent({
    emits: ['add', 'close'],
    setup: (_, { emit }) => () => h('button', {
      type: 'button',
      onClick: () => {
        emit('add', refereeClipDraft(request, 'CD Vallobín vs Real Titánico 30-10-2026'));
        emit('close');
      },
    }, 'Recortar (prueba)'),
  }),
}));

const Page = defineComponent({ render: () => null });
const router = () => createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Page },
    { path: '/arbitros', name: 'referees', component: Page },
    { path: '/arbitros/:refereeId', name: 'referee', component: Page },
    { path: '/partidos/:matchId', name: 'match', component: Page },
  ],
});

const clip = (overrides: Partial<RefereeClipDto> = {}): RefereeClipDto => ({
  id: 'clip-1',
  verdict: 'Wrong',
  call: 'Penalty',
  minute: 34,
  note: 'El defensa toca balón antes',
  durationSeconds: 12.5,
  status: 'Ready',
  hasPoster: true,
  hidden: false,
  ...overrides,
});

const officials = (teamRatings: TeamRatingDto[] = [], myClipsLeft = 0): MatchOfficialsDto => ({
  matchId: 'match-1',
  homeTeam: { id: 'team-home', name: 'CD Vallobín', crestUrl: null } as MatchOfficialsDto['homeTeam'],
  awayTeam: { id: 'team-away', name: 'Real Titánico', crestUrl: null } as MatchOfficialsDto['awayTeam'],
  categoryKey: null,
  category: null,
  played: true,
  canRate: teamRatings.length === 0,
  needsLicense: false,
  raterTeamId: 'team-home',
  raterTeamName: 'CD Vallobín',
  officials: [{
    refereeId: 'referee-1',
    name: 'Samuel Ovalle Arias',
    role: 'Referee',
    average: null,
    ratings: teamRatings.length,
    teamRatings,
    myScore: teamRatings[0]?.score ?? null,
    myNoVote: false,
    myClipsLeft,
  }],
});

const rated = (clips: RefereeClipDto[] = []): TeamRatingDto => ({
  teamId: 'team-home',
  teamName: 'CD Vallobín',
  teamCrestUrl: null,
  score: 6,
  noVote: false,
  comment: null,
  commentHidden: false,
  clips,
  ratedBy: { name: 'CD Vallobín', club: true, staffRole: null } as TeamRatingDto['ratedBy'],
  ratedAt: '2026-12-07T10:00:00Z',
});

afterEach(() => vi.restoreAllMocks());

describe('jugadas adjuntas a la nota a un árbitro', () => {
  it('se resumen con el acierto o el error, la decisión y el minuto', () => {
    expect(refereeClipCaption(clip())).toBe('Error · Penalti · min. 34');
    expect(refereeClipCaption(clip({ verdict: 'Right', call: 'Offside', minute: null }))).toBe('Acierto · Fuera de juego');
    expect(isRefereeClipPreparing(clip({ status: 'Rendering' }))).toBe(true);
    expect(isRefereeClipPreparing(clip({ status: 'Pending', hidden: true }))).toBe(false);
  });

  it('se ven en público con su portada; la retirada y la que se prepara, sin vídeo', () => {
    const wrapper = mount(RefereeClipList, {
      props: {
        teamName: 'CD Vallobín',
        clips: [clip(), clip({ id: 'clip-2', hidden: true, note: null, hasPoster: false }), clip({ id: 'clip-3', status: 'Pending', hasPoster: false })],
      },
    });
    const items = wrapper.findAll('li');
    expect(items[0]!.find('img').attributes('src')).toContain('/media/referee-clips/clip-1/poster');
    expect(items[0]!.text()).toContain('Error');
    expect(items[0]!.text()).toContain('El defensa toca balón antes');
    expect(items[1]!.text()).toContain('Retirada por la administración');
    expect(items[1]!.find('button').exists()).toBe(false);
    expect(items[2]!.text()).toContain('Preparándose');
  });

  it('se adjuntan antes de guardar la nota, se confirman con ella y van en el guardado', async () => {
    storeSession({ account: clubAccount() });
    vi.spyOn(api.referees, 'matchOfficials').mockResolvedValue(officials());
    const savedRating: TeamRatingDto = {
      teamId: 'team-home',
      teamName: 'CD Vallobín',
      teamCrestUrl: null,
      score: 4,
      noVote: false,
      comment: null,
      commentHidden: false,
      clips: [clip({ status: 'Pending', hasPoster: false })],
      ratedBy: { name: 'CD Vallobín', club: true, staffRole: null } as TeamRatingDto['ratedBy'],
      ratedAt: '2026-12-07T10:00:00Z',
    };
    const rate = vi.spyOn(api.referees, 'rate').mockResolvedValue(officials([savedRating]));
    const wrapper = mount(MatchOfficialsPanel, { props: { matchId: 'match-1' }, global: { plugins: [router()] } });
    await flushPromises();
    const button = (text: string) => wrapper.findAll('button').find((b) => b.text().includes(text))!;

    wrapper.findComponent({ name: 'StarInput' }).vm.$emit('update:modelValue', 4);
    await button('Adjuntar una jugada').trigger('click');
    await flushPromises();
    await button('Recortar (prueba)').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Penalti');
    expect(wrapper.text()).toContain('(1 de 5)');

    await button('Guardar nota').trigger('click');
    await flushPromises();
    expect(confirmState.message).toContain('Lleva una jugada del vídeo del partido.');
    settleConfirm(true);
    await flushPromises();
    expect(confirmState.message).toContain('con la jugada');
    settleConfirm(true);
    await flushPromises();

    expect(rate).toHaveBeenCalledWith('match-1', 'referee-1', expect.objectContaining({ score: 4, clips: [request] }));
    expect(wrapper.text()).toContain('La jugada se está preparando');
    expect(wrapper.text()).toContain('Preparándose');
    wrapper.unmount();
  });

  it('quien puso la nota le añade jugadas después, hasta 5 entre todas, con una confirmación', async () => {
    storeSession({ account: clubAccount() });
    vi.spyOn(api.referees, 'matchOfficials').mockResolvedValue(officials([rated([clip()])], 4));
    const attach = vi.spyOn(api.referees, 'attachClips').mockResolvedValue(officials([rated([clip(), clip({ id: 'clip-2', status: 'Pending', hasPoster: false })])], 3));
    const wrapper = mount(MatchOfficialsPanel, { props: { matchId: 'match-1' }, global: { plugins: [router()] } });
    await flushPromises();
    const button = (text: string) => wrapper.findAll('button').find((b) => b.text().includes(text));

    // La nota ya está puesta: ni estrellas ni «Guardar nota», pero sí añadir jugadas, con las que le caben.
    expect(wrapper.findComponent({ name: 'StarInput' }).exists()).toBe(false);
    expect(wrapper.text()).toContain('Añadir jugadas a tu nota');
    expect(wrapper.text()).toContain('(0 de 4)');
    expect(button('Guardar la jugada')).toBeUndefined();

    await button('Adjuntar una jugada')!.trigger('click');
    await flushPromises();
    await button('Recortar (prueba)')!.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('(1 de 4)');

    await button('Guardar la jugada')!.trigger('click');
    await flushPromises();
    expect(confirmState.title).toContain('¿Añadir una jugada a tu nota a Samuel Ovalle Arias?');
    expect(confirmState.message).toContain('son definitivas');
    settleConfirm(true);
    await flushPromises();

    expect(attach).toHaveBeenCalledWith('match-1', 'referee-1', { clips: [request], teamId: 'team-home', confirmed: true });
    expect(wrapper.text()).toContain('Jugada añadida a tu nota: en unos segundos se podrán ver.');
    expect(wrapper.text()).toContain('(0 de 3)');
    wrapper.unmount();
  });

  it('sin hueco o si la nota la puso otro, no se ofrece añadir jugadas', async () => {
    storeSession({ account: clubAccount() });
    vi.spyOn(api.referees, 'matchOfficials').mockResolvedValue(officials([rated()], 0));
    const wrapper = mount(MatchOfficialsPanel, { props: { matchId: 'match-1' }, global: { plugins: [router()] } });
    await flushPromises();

    expect(wrapper.text()).not.toContain('Añadir jugadas a tu nota');
    expect(wrapper.findAll('button').some((b) => b.text().includes('Adjuntar una jugada'))).toBe(false);
    wrapper.unmount();
  });
});
