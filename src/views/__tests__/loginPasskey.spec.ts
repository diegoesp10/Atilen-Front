import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { authResponse } from '@/test/factories';
import { autofillAvailable, getPasskey, passkeysSupported } from '@/utils/passkeys';
import LoginView from '@/views/LoginView.vue';

vi.mock('@/utils/passkeys', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/passkeys')>()),
  passkeysSupported: vi.fn(() => true),
  autofillAvailable: vi.fn(async () => false),
  getPasskey: vi.fn(),
}));

const requestOptions = { challenge: 'AQ', rpId: 'localhost', userVerification: 'required' };
const empty = { render: () => null };

beforeEach(() => {
  vi.mocked(passkeysSupported).mockReturnValue(true);
  vi.mocked(autofillAvailable).mockResolvedValue(false);
  vi.mocked(getPasskey).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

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
  await router.push('/login?redirect=/club');
  router.addRoute({ path: '/club', name: 'club', component: empty });
  const wrapper = mount(LoginView, { global: { plugins: [router], stubs: { AuthPitchPlay: true, InfoTip: true } } });
  await flushPromises();
  return { wrapper, router };
}

const passkeyButton = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('button').find((b) => b.text().includes('Entrar con huella o cara'))!;

describe('«Entrar» con huella o cara', () => {
  it('el botón firma el reto con el dispositivo y abre la sesión como la contraseña', async () => {
    vi.spyOn(api.passkeys, 'signInOptions').mockResolvedValue({ challengeId: 'reto', options: requestOptions });
    vi.mocked(getPasskey).mockResolvedValue({ id: 'firma' } as never);
    const signIn = vi.spyOn(api.passkeys, 'signIn').mockResolvedValue(authResponse());
    const { wrapper, router } = await mountLogin();

    await wrapper.find('input[type="checkbox"]').setValue(false);
    await passkeyButton(wrapper).trigger('click');
    await flushPromises();

    expect(getPasskey).toHaveBeenCalledWith(requestOptions, { autofill: false });
    expect(signIn).toHaveBeenCalledWith({ challengeId: 'reto', credential: { id: 'firma' }, rememberMe: false });
    expect(useAuthStore().isAuthenticated).toBe(true);
    expect(router.currentRoute.value.path).toBe('/club');
  });

  it('el email avisa al navegador de que puede sugerir las passkeys', async () => {
    const { wrapper } = await mountLogin();
    expect(wrapper.get('#email').attributes('autocomplete')).toBe('username webauthn');
  });

  it('cancelar en el dispositivo no enseña ningún error', async () => {
    vi.spyOn(api.passkeys, 'signInOptions').mockResolvedValue({ challengeId: 'reto', options: requestOptions });
    vi.mocked(getPasskey).mockRejectedValue(new DOMException('cancelado', 'NotAllowedError'));
    const signIn = vi.spyOn(api.passkeys, 'signIn');
    const { wrapper } = await mountLogin();

    await passkeyButton(wrapper).trigger('click');
    await flushPromises();

    expect(signIn).not.toHaveBeenCalled();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('una passkey que ya no vale lo dice con el mensaje de la API', async () => {
    const invalid = 'No hemos podido entrar con la huella o la cara de este dispositivo.';
    vi.spyOn(api.passkeys, 'signInOptions').mockResolvedValue({ challengeId: 'reto', options: requestOptions });
    vi.mocked(getPasskey).mockResolvedValue({ id: 'firma' } as never);
    vi.spyOn(api.passkeys, 'signIn').mockRejectedValue(new ApiError(401, { detail: invalid, code: 'auth.passkey_invalid' }));
    const { wrapper } = await mountLogin();

    await passkeyButton(wrapper).trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain(invalid);
    expect(useAuthStore().isAuthenticated).toBe(false);
  });

  it('con autocompletado, la passkey elegida en el campo del email entra sin pulsar nada', async () => {
    vi.mocked(autofillAvailable).mockResolvedValue(true);
    vi.spyOn(api.passkeys, 'signInOptions').mockResolvedValue({ challengeId: 'reto', options: requestOptions });
    vi.mocked(getPasskey).mockResolvedValue({ id: 'firma' } as never);
    vi.spyOn(api.passkeys, 'signIn').mockResolvedValue(authResponse());
    const { router } = await mountLogin();
    await flushPromises();

    expect(getPasskey).toHaveBeenCalledWith(requestOptions, expect.objectContaining({ autofill: true }));
    expect(router.currentRoute.value.path).toBe('/club');
  });

  it('el autocompletado es una ayuda: si al abrir no hay reto, no dice nada ni tapa otros avisos', async () => {
    vi.mocked(autofillAvailable).mockResolvedValue(true);
    const options = vi.spyOn(api.passkeys, 'signInOptions').mockRejectedValue(new ApiError(429, { detail: 'Demasiados intentos', code: 'auth.passkey_too_many' }));
    const auth = useAuthStore();
    auth.recoveryEmail = 'pepe@club.es';
    auth.passwordReset = true;
    const { wrapper } = await mountLogin();
    await flushPromises();

    expect(options).toHaveBeenCalledTimes(1);
    expect(getPasskey).not.toHaveBeenCalled();
    expect(wrapper.text()).not.toContain('Demasiados intentos');
    expect(wrapper.text()).toContain('Contraseña cambiada');
  });

  it('en una dirección sin passkeys (una IP) no aparece el botón', async () => {
    vi.mocked(passkeysSupported).mockReturnValue(false);
    const { wrapper } = await mountLogin();
    expect(wrapper.find('[data-testid="passkey-sign-in"]').exists()).toBe(false);
  });
});
