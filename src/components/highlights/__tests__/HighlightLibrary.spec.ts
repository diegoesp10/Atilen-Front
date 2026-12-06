import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { coachAccount, playerAccount, storeSession } from '@/test/factories';
import type { HighlightQuotaDto } from '@/types/highlights';
import AgendaHighlightsView from '@/views/personal/AgendaHighlightsView.vue';
import MyHighlightsView from '@/views/player/MyHighlightsView.vue';

// «Jugadas» de la Agenda del técnico y «Mis jugadas» del jugador sin ninguna jugada (06-12-2026): sale el vacío con lo que
// hay que hacer para tener una, nunca «Se ha producido un error inesperado.».

const quota = (over: Partial<HighlightQuotaDto> = {}): HighlightQuotaDto => ({
  saved: 0,
  max: 200,
  clubName: null,
  clubIncluded: null,
  clubUsed: 0,
  ownLicense: false,
  canSave: true,
  ...over,
});

const failure = () => new ApiError(500, { status: 500, title: 'Error interno', detail: 'Se ha producido un error inesperado.' });

async function open(view: unknown) {
  const wrapper = mount(view as never, { global: { stubs: { PageHeader: true } } });
  await flushPromises();
  await flushPromises();
  return wrapper;
}

describe('biblioteca de jugadas vacía', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('el técnico sin jugadas ve «Aún no tienes jugadas» y cómo guardarlas, sin error', async () => {
    storeSession({ account: coachAccount() });
    vi.spyOn(api.highlights, 'mine').mockResolvedValue([]);
    vi.spyOn(api.highlights, 'quota').mockResolvedValue(quota());

    const wrapper = await open(AgendaHighlightsView);

    expect(wrapper.text()).toContain('Aún no tienes jugadas');
    expect(wrapper.text()).toContain('«Guardar como jugada»');
    expect(wrapper.text()).toContain('0 de 200');
    expect(wrapper.text()).not.toContain('error inesperado');
  });

  it('el jugador sin jugadas ve el vacío con lo que le cubre su club', async () => {
    storeSession({ account: playerAccount() });
    vi.spyOn(api.highlights, 'mine').mockResolvedValue([]);
    vi.spyOn(api.highlights, 'quota').mockResolvedValue(quota({ clubName: 'CD Vallobín', clubIncluded: 10 }));

    const wrapper = await open(MyHighlightsView);

    expect(wrapper.text()).toContain('Aún no tienes jugadas');
    expect(wrapper.text()).toContain('Las que te mande tu cuerpo técnico también llegan aquí');
    expect(wrapper.text()).toContain('0 de 10');
    expect(wrapper.text()).not.toContain('error inesperado');
  });

  it('si el cupo no llega, la biblioteca sale igual: vacía y sin el error', async () => {
    storeSession({ account: coachAccount() });
    vi.spyOn(api.highlights, 'mine').mockResolvedValue([]);
    vi.spyOn(api.highlights, 'quota').mockRejectedValue(failure());

    const wrapper = await open(AgendaHighlightsView);

    expect(wrapper.text()).toContain('Aún no tienes jugadas');
    expect(wrapper.text()).toContain('0 jugadas');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('error inesperado');
  });

  it('si no llega la lista, sí lo dice', async () => {
    storeSession({ account: coachAccount() });
    vi.spyOn(api.highlights, 'mine').mockRejectedValue(failure());
    vi.spyOn(api.highlights, 'quota').mockResolvedValue(quota());

    const wrapper = await open(AgendaHighlightsView);

    expect(wrapper.text()).toContain('Se ha producido un error inesperado.');
    expect(wrapper.text()).not.toContain('Aún no tienes jugadas');
  });
});
