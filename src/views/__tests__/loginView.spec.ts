import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { toasts } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth';
import { authResponse } from '@/test/factories';
import LoginView from '@/views/LoginView.vue';

afterEach(() => {
  vi.restoreAllMocks();
});

const empty = { render: () => null };
const pending = 'Tu cuenta está pendiente de baja: se borrará el 9 de enero de 2027. Si quieres seguir usándola, cancela la baja.';

async function mountLogin() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: empty },
      { path: '/login', name: 'login', component: LoginView },
      { path: '/registro', name: 'register', component: empty },
      { path: '/recuperar', name: 'forgot-password', component: empty },
    ],
  });
  await router.push('/login');
  const wrapper = mount(LoginView, { global: { plugins: [router], stubs: { AuthPitchPlay: true } } });
  return { wrapper, router };
}

async function signIn(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('#email').setValue('pepe@club.es');
  await wrapper.get('#password').setValue('Secreta-123');
  await wrapper.get('form').trigger('submit');
  await flushPromises();
}

describe('«Entrar» con una baja', () => {
  it('recién pedida, el email ya viene escrito y el aviso dice hasta cuándo se puede cancelar', async () => {
    const auth = useAuthStore();
    auth.recoveryEmail = 'pepe@club.es';
    auth.deletionDueAt = '2027-01-09T10:00:00Z';
    const { wrapper } = await mountLogin();

    expect((wrapper.get('#email').element as HTMLInputElement).value).toBe('pepe@club.es');
    expect(wrapper.text()).toContain('Baja pedida: tu cuenta se borrará el 9 de enero de 2027.');
    expect(auth.deletionDueAt).toBeNull();
  });

  it('pendiente, el login enseña el mensaje y «Cancelar la baja» entra con lo escrito', async () => {
    vi.spyOn(api.auth, 'login').mockRejectedValue(new ApiError(409, { detail: pending, code: 'privacy.deletion_pending' }));
    const cancel = vi.spyOn(api.auth, 'cancelDeletion').mockResolvedValue(authResponse());
    const { wrapper, router } = await mountLogin();

    await signIn(wrapper);
    expect(wrapper.text()).toContain(pending);
    const button = wrapper.findAll('button').find((b) => b.text() === 'Cancelar la baja')!;
    await button.trigger('click');
    await flushPromises();

    expect(cancel).toHaveBeenCalledWith({ email: 'pepe@club.es', password: 'Secreta-123', rememberMe: true });
    expect(useAuthStore().isAuthenticated).toBe(true);
    expect(toasts).toMatchObject([{ kind: 'success', title: 'Baja cancelada' }]);
    expect(router.currentRoute.value.name).toBe('home');
  });

  it('otro fallo del login sigue en rojo, sin el botón', async () => {
    vi.spyOn(api.auth, 'login').mockRejectedValue(new ApiError(401, { detail: 'Email o contraseña incorrectos.', code: 'auth.invalid_credentials' }));
    const { wrapper } = await mountLogin();

    await signIn(wrapper);

    expect(wrapper.text()).toContain('Email o contraseña incorrectos.');
    expect(wrapper.text()).not.toContain('Cancelar la baja');
  });
});
