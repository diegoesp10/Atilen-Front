import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import HighlightEditor from '@/components/highlights/HighlightEditor.vue';
import { formatClipClock, highlightKindOf, parseClipClock } from '@/components/highlights/highlights';
import { coachAccount, playerAccount, storeSession } from '@/test/factories';
import type { HighlightDto, HighlightEditorDto } from '@/types/highlights';

const Page = defineComponent({ render: () => null });

const editor = (overrides: Partial<HighlightEditorDto> = {}): HighlightEditorDto => ({
  canCreate: true,
  canChoosePlayers: true,
  minSeconds: 3,
  maxSeconds: 60,
  saved: 2,
  maxPerAccount: 200,
  players: [
    { squadPlayerId: 'sp-pelayo', name: 'Pelayo Fernández', position: 'Forward', hasAccount: true, alreadyHas: false, protagonist: false },
    { squadPlayerId: 'sp-xuan', name: 'Xuan Sin Cuenta', position: 'Defender', hasAccount: false, alreadyHas: false, protagonist: false },
  ],
  ...overrides,
});

function setup(dto: HighlightEditorDto, at = 754.34) {
  vi.spyOn(api.highlights, 'editor').mockResolvedValue(dto);
  const create = vi.spyOn(api.highlights, 'create').mockResolvedValue({ id: 'h1', title: 'Golazo' } as HighlightDto);
  const player = { currentTime: vi.fn(() => at), seek: vi.fn(), playRange: vi.fn() };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/agenda/jugadas', name: 'agenda-highlights', component: Page },
      { path: '/mis-jugadas', name: 'my-highlights', component: Page },
    ],
  });
  const wrapper = mount(HighlightEditor, { props: { videoId: 'video-1', durationSeconds: 5400, player }, global: { plugins: [router] } });
  return { wrapper, create, player };
}

const button = (wrapper: ReturnType<typeof setup>['wrapper'], text: string) => wrapper.findAll('button').find((b) => b.text().includes(text))!;

describe('tiempos de una jugada', () => {
  it('se escriben a la décima y se leen como se escriben', () => {
    expect(formatClipClock(754.34)).toBe('12:34,3');
    expect(formatClipClock(3723.4)).toBe('1:02:03,4');
    expect(parseClipClock('12:34,3')).toBe(754.3);
    expect(parseClipClock('12:34.5')).toBe(754.5);
    expect(parseClipClock('754,5')).toBe(754.5);
    expect(parseClipClock('1:02:03')).toBe(3723);
    expect(parseClipClock('12:75')).toBeNull();
    expect(parseClipClock('doce')).toBeNull();
  });

  it('una acción del Ojeador se guarda con el tipo que más se le parece', () => {
    expect(highlightKindOf(['shots', 'shotsOnTarget', 'goals'])).toBe('Goal');
    expect(highlightKindOf(['shotsOnTarget'])).toBe('Shot');
    expect(highlightKindOf(['saves'])).toBe('Save');
    expect(highlightKindOf(['ballLosses'])).toBe('Other');
  });
});

describe('editor de jugadas bajo el vídeo', () => {
  it('no sale a quien no puede guardarlas', async () => {
    storeSession({ account: coachAccount() });
    const { wrapper } = setup(editor({ canCreate: false }));
    await flushPromises();

    expect(wrapper.find('section').exists()).toBe(false);
  });

  it('el técnico marca el inicio, el final sale 10 s después y la guarda con sus protagonistas', async () => {
    storeSession({ account: coachAccount() });
    const { wrapper, create, player } = setup(editor());
    await flushPromises();

    await button(wrapper, 'Aquí').trigger('click');
    expect((wrapper.find('#highlight-start').element as HTMLInputElement).value).toBe('12:34,3');
    expect((wrapper.find('#highlight-end').element as HTMLInputElement).value).toBe('12:44,3');
    expect(wrapper.text()).toContain('Dura 10 s');

    await button(wrapper, 'Ver el tramo').trigger('click');
    expect(player.playRange).toHaveBeenCalledWith(754.3, 764.3);

    await wrapper.find('#highlight-title').setValue('Golazo de Pelayo');
    await button(wrapper, 'Pelayo Fernández').trigger('click');
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await button(wrapper, 'Guardar la jugada').trigger('click');
    await flushPromises();

    expect(create).toHaveBeenCalledWith('video-1', {
      startSeconds: 754.3,
      endSeconds: 764.3,
      title: 'Golazo de Pelayo',
      kind: 'Goal',
      origin: 'Manual',
      playerIds: ['sp-pelayo'],
      sendToPlayers: true,
    });
    expect(wrapper.text()).toContain('está en tu biblioteca');
    expect(wrapper.text()).toContain('3 de 200');
  });

  it('un tramo de más de un minuto no se puede guardar', async () => {
    storeSession({ account: playerAccount() });
    const { wrapper } = setup(editor({ canChoosePlayers: false, players: [] }));
    await flushPromises();

    await wrapper.find('#highlight-start').setValue('10:00');
    await wrapper.find('#highlight-start').trigger('blur');
    await wrapper.find('#highlight-end').setValue('11:30');
    await wrapper.find('#highlight-end').trigger('blur');
    await wrapper.find('#highlight-title').setValue('Carrerón');

    expect(wrapper.text()).toContain('Una jugada dura entre 3 y 60 segundos.');
    expect(button(wrapper, 'Guardar la jugada').attributes('disabled')).toBeDefined();
    expect(wrapper.text()).not.toContain('Protagonistas');
  });
});
