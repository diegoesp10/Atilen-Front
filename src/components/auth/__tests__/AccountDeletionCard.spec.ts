import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import AccountDeletionCard from '@/components/auth/AccountDeletionCard.vue';
import { confirmState, settleConfirm } from '@/composables/useConfirm';
import { useAuthStore } from '@/stores/auth';
import { clubAccount, coachAccount, fakeJwt, playerAccount, storeSession } from '@/test/factories';

afterEach(() => {
  settleConfirm(false);
  vi.restoreAllMocks();
});

const empty = { render: () => null };

async function mountCard(account = coachAccount()) {
  storeSession({ token: fakeJwt({ email: 'pepe@club.es' }), account });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/configuracion', name: 'settings', component: empty },
      { path: '/login', name: 'login', component: empty },
      { path: '/club/pases', name: 'club-passes', component: empty },
    ],
  });
  await router.push('/configuracion');
  const wrapper = mount(AccountDeletionCard, { global: { plugins: [router] } });
  return { wrapper, router, auth: useAuthStore() };
}

async function ask(wrapper: ReturnType<typeof mount>, password = 'Secreta-123', confirm = true) {
  await wrapper.get('#deletion-password').setValue(password);
  await wrapper.get('form').trigger('submit');
  await flushPromises();
  settleConfirm(confirm);
  await flushPromises();
}

describe('tarjeta «Darme de baja»', () => {
  it.each([
    ['jugador', playerAccount, 'tu ficha queda en su historial como «De baja»'],
    ['técnico', coachAccount, 'a nombre de «Técnico dado de baja»'],
    ['club', clubAccount, 'Las plantillas de tus equipos se guardan cerradas'],
  ])('dice qué pasa con lo de la cuenta de %s', async (_, account, text) => {
    expect((await mountCard(account())).wrapper.text()).toContain(text);
  });

  it('sin contraseña no se puede pedir', async () => {
    const { wrapper } = await mountCard();
    expect(wrapper.get('button.btn-danger').attributes('disabled')).toBeDefined();
  });

  it('pide confirmación; si se echa atrás, no llama a la API', async () => {
    const request = vi.spyOn(api.auth, 'requestDeletion');
    const { wrapper } = await mountCard();

    await wrapper.get('#deletion-password').setValue('Secreta-123');
    await wrapper.get('form').trigger('submit');
    expect(confirmState).toMatchObject({ open: true, title: 'Darme de baja', danger: true });
    settleConfirm(false);
    await flushPromises();

    expect(request).not.toHaveBeenCalled();
  });

  it('con la baja pedida, olvida la sesión sin «Salir» y va a «Entrar» con el email y la fecha', async () => {
    const request = vi.spyOn(api.auth, 'requestDeletion').mockResolvedValue({ dueAt: '2027-01-09T10:00:00Z' });
    const logout = vi.spyOn(api.auth, 'logout');
    const { wrapper, router, auth } = await mountCard();

    await ask(wrapper);

    expect(request).toHaveBeenCalledWith({ password: 'Secreta-123' });
    expect(logout).not.toHaveBeenCalled();
    expect(auth.isAuthenticated).toBe(false);
    expect(auth.expired).toBe(false);
    expect(auth.deletionDueAt).toBe('2027-01-09T10:00:00Z');
    expect(auth.recoveryEmail).toBe('pepe@club.es');
    expect(router.currentRoute.value.name).toBe('login');
  });

  it('la contraseña mal, bajo su campo; la sesión sigue', async () => {
    vi.spyOn(api.auth, 'requestDeletion').mockRejectedValue(new ApiError(400, { errors: { password: ['La contraseña actual no es correcta.'] } }));
    const { wrapper, router, auth } = await mountCard();

    await ask(wrapper, 'otra');

    expect(wrapper.find('.field-error').text()).toBe('La contraseña actual no es correcta.');
    expect(auth.isAuthenticated).toBe(true);
    expect(router.currentRoute.value.name).toBe('settings');
  });

  it('un club con saldo sin cobrar lo ve en rojo, con el enlace a «Pases»', async () => {
    const detail = 'El club tiene 25,00 € de saldo sin cobrar: pide el cobro en «Pases», pestaña «Cobros», antes de darte de baja.';
    vi.spyOn(api.auth, 'requestDeletion').mockRejectedValue(new ApiError(409, { detail, code: 'privacy.deletion_balance' }));
    const { wrapper } = await mountCard(clubAccount());

    await ask(wrapper);

    const alert = wrapper.get('[role="alert"]');
    expect(alert.text()).toContain(detail);
    expect(alert.get('a').attributes('href')).toBe('/club/pases');
  });
});
