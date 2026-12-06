import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import HighlightEditor from '@/components/highlights/HighlightEditor.vue';
import { formatClipClock, highlightKindOf, highlightQuotaView, parseClipClock } from '@/components/highlights/highlights';
import { coachAccount, playerAccount, storeSession } from '@/test/factories';
import type { HighlightDto, HighlightEditorDto, HighlightQuotaDto } from '@/types/highlights';

const Page = defineComponent({ render: () => null });

const quota = (overrides: Partial<HighlightQuotaDto> = {}): HighlightQuotaDto => ({
  saved: 2,
  max: 200,
  clubName: 'CD Vallobín',
  clubIncluded: null,
  clubUsed: 2,
  ownLicense: false,
  canSave: true,
  ...overrides,
});

const editor = (overrides: Partial<HighlightEditorDto> = {}): HighlightEditorDto => ({
  canCreate: true,
  canChoosePlayers: true,
  minSeconds: 3,
  maxSeconds: 60,
  quota: quota(),
  players: [
    { squadPlayerId: 'sp-pelayo', name: 'Pelayo Fernández', position: 'Forward', hasAccount: true, alreadyHas: false, protagonist: false, hasRoom: true },
    { squadPlayerId: 'sp-xuan', name: 'Xuan Sin Cuenta', position: 'Defender', hasAccount: false, alreadyHas: false, protagonist: false, hasRoom: true },
  ],
  ...overrides,
});

// after: lo que devuelve el editor al ponerse al día tras guardar.
function setup(dto: HighlightEditorDto, at = 754.34, after: HighlightEditorDto = dto) {
  vi.spyOn(api.highlights, 'editor').mockResolvedValueOnce(dto).mockResolvedValue(after);
  const create = vi.spyOn(api.highlights, 'create').mockResolvedValue({ id: 'h1', title: 'Golazo' } as HighlightDto);
  const player = { currentTime: vi.fn(() => at), seek: vi.fn(), playRange: vi.fn() };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/agenda/jugadas', name: 'agenda-highlights', component: Page },
      { path: '/mis-jugadas', name: 'my-highlights', component: Page },
      { path: '/licencias', name: 'licenses', component: Page },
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

describe('cupo de jugadas', () => {
  it('al técnico se las cubre todas el club, hasta el máximo por cuenta', () => {
    expect(highlightQuotaView(quota(), true)).toEqual({ used: 2, limit: 200, coverage: 'te las cubre el CD Vallobín', blocked: null });
    expect(highlightQuotaView(quota({ saved: 200, canSave: false }), true).blocked).toEqual({
      message: 'Tienes las 200 jugadas que caben en tu biblioteca: quita alguna para guardar otra.',
      license: false,
    });
  });

  it('al jugador su club le cubre unas pocas y, llenas, le lleva a su licencia', () => {
    const covered = highlightQuotaView(quota({ saved: 12, clubIncluded: 10, clubUsed: 10, canSave: false }), false);

    expect(covered.used).toBe(10);
    expect(covered.limit).toBe(10);
    expect(covered.coverage).toBe('te las cubre el CD Vallobín · 2 más de antes');
    expect(covered.blocked).toEqual({
      message: 'Ya tienes las 10 jugadas que te cubre el CD Vallobín: quita alguna o activa tu licencia para guardar hasta 200.',
      license: true,
    });
  });

  it('con su licencia llega al máximo, y sin club ni licencia conserva las suyas', () => {
    const licensed = highlightQuotaView(quota({ saved: 14, clubIncluded: 10, clubUsed: 10, ownLicense: true }), false);
    expect(licensed).toMatchObject({ used: 14, limit: 200, coverage: '10 de 10 te las cubre el CD Vallobín; el resto, tu licencia', blocked: null });

    const alone = highlightQuotaView(quota({ saved: 4, clubName: null, clubUsed: 0, canSave: false }), false);
    expect(alone.limit).toBeNull();
    expect(alone.blocked?.license).toBe(true);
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
    const { wrapper, create, player } = setup(editor(), 754.34, editor({ quota: quota({ saved: 3, clubUsed: 3 }) }));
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

  it('el jugador con todas las que le cubre el club no puede guardar otra y ve cómo tener más', async () => {
    storeSession({ account: playerAccount() });
    const full = quota({ saved: 10, clubIncluded: 10, clubUsed: 10, canSave: false });
    const { wrapper } = setup(editor({ canChoosePlayers: false, players: [], quota: full }));
    await flushPromises();

    await button(wrapper, 'Aquí').trigger('click');
    await wrapper.find('#highlight-title').setValue('Carrerón');

    expect(wrapper.text()).toContain('10 de 10');
    expect(wrapper.text()).toContain('Ya tienes las 10 jugadas que te cubre el CD Vallobín');
    expect(wrapper.find('a[href="/licencias"]').exists()).toBe(true);
    expect(button(wrapper, 'Guardar la jugada').attributes('disabled')).toBeDefined();
  });
});
