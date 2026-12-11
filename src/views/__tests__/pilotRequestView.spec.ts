import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import PilotRequestView from '@/views/PilotRequestView.vue';

afterEach(() => {
  vi.restoreAllMocks();
});

const empty = { render: () => null };

async function mountPilot() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: empty },
      { path: '/piloto', name: 'pilot', component: PilotRequestView },
      { path: '/registro', name: 'register', component: empty },
      { path: '/privacidad', name: 'privacy', component: empty },
    ],
  });
  await router.push('/piloto');
  return mount(PilotRequestView, { global: { plugins: [router], stubs: { AuthPitchPlay: true } } });
}

async function fill(wrapper: Awaited<ReturnType<typeof mountPilot>>) {
  await wrapper.get('#pilot-club').setValue('  CD Vallobín ');
  await wrapper.get('#pilot-name').setValue('Marta Suárez');
  await wrapper.get('#pilot-email').setValue(' marta@vallobin.es ');
  await wrapper.get('#pilot-teams').setValue('Infantil A');
}

describe('«Pedir el piloto»', () => {
  it('manda lo escrito sin espacios de sobra, lo opcional vacío como null y la trampa vacía', async () => {
    const submit = vi.spyOn(api.pilot, 'submit').mockResolvedValue(null);
    const wrapper = await mountPilot();

    await fill(wrapper);
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(submit).toHaveBeenCalledWith({
      clubName: 'CD Vallobín', contactName: 'Marta Suárez', role: null, email: 'marta@vallobin.es', phone: null, teams: 'Infantil A', message: null, website: '',
    });
    expect(wrapper.text()).toContain('Te escribiremos a marta@vallobin.es en unos días.');
  });

  it('enseña cada error en su campo y el de demasiadas solicitudes arriba', async () => {
    const submit = vi.spyOn(api.pilot, 'submit')
      .mockRejectedValueOnce(new ApiError(400, { title: 'Datos no válidos', errors: { email: ['Escribe un correo en el que podamos contestarte.'] } }))
      .mockRejectedValueOnce(new ApiError(429, { detail: 'Has mandado varias solicitudes seguidas. Vuelve a intentarlo dentro de 40 minutos.', code: 'pilot_request.too_many' }));
    const wrapper = await mountPilot();

    await fill(wrapper);
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.get('#pilot-email').element.parentElement!.textContent).toContain('Escribe un correo en el que podamos contestarte.');

    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('Vuelve a intentarlo dentro de 40 minutos.');
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('no se puede mandar sin club, nombre y correo', async () => {
    const wrapper = await mountPilot();
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined();
    await fill(wrapper);
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined();
  });
});
