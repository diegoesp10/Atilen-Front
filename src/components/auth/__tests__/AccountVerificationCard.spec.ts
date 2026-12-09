import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import AccountVerificationCard from '@/components/auth/AccountVerificationCard.vue';
import { toasts } from '@/composables/useToast';
import { clubAccount, fakeJwt, storeSession } from '@/test/factories';

// Cada tarjeta escucha el foco de la ventana: la de un test no debe seguir escuchando en el siguiente.
enableAutoUnmount(afterEach);

function setup(verifiedAt: string | null) {
  const account = { ...clubAccount(), verifiedAt };
  storeSession({ token: fakeJwt({ email: 'secretaria@vallobin.es' }), account });
  const wrapper = mount(AccountVerificationCard, { global: { stubs: { teleport: true } } });
  return { account, wrapper };
}

const card = (wrapper: ReturnType<typeof setup>['wrapper']) => wrapper.find('[data-testid="verify-account-card"]');
const sendButton = (wrapper: ReturnType<typeof setup>['wrapper']) => wrapper.findAll('button').find((b) => b.text().startsWith('Mandar'))!;

describe('tarjeta «Verifica tu cuenta» de la configuración', () => {
  it('sin verificar: lo avisa, dice a qué correo llega, lo manda a ese correo y lo confirma con un aviso flotante', async () => {
    const resend = vi.spyOn(api.auth, 'resendVerification').mockResolvedValue({ email: 'secretaria@vallobin.es' });
    const { wrapper } = setup(null);

    expect(card(wrapper).text()).toContain('Tu cuenta aún no está verificada');
    expect(card(wrapper).text()).toContain('Llega a secretaria@vallobin.es, el correo de tu cuenta.');
    expect(sendButton(wrapper).text()).toBe('Mandarme el correo');

    await sendButton(wrapper).trigger('click');
    await flushPromises();

    expect(resend).toHaveBeenCalledOnce();
    expect(card(wrapper).text()).toContain('Te lo hemos mandado a secretaria@vallobin.es');
    expect(card(wrapper).text()).not.toContain('Tu cuenta aún no está verificada');
    expect(sendButton(wrapper).text()).toBe('Mandarlo otra vez');
    expect(toasts).toMatchObject([{ kind: 'success', title: 'Correo enviado a secretaria@vallobin.es' }]);
  });

  it('verificada no sale', () => {
    const { wrapper } = setup('2026-12-03T10:00:00Z');
    expect(card(wrapper).exists()).toBe(false);
  });

  it('pedirlo otra vez enseguida lo dice en un aviso flotante, no en rojo dentro de la tarjeta', async () => {
    const tooSoon = 'El correo para verificar la cuenta se acaba de mandar: espera un par de minutos antes de pedir otro (como mucho 5 al día).';
    vi.spyOn(api.auth, 'resendVerification').mockRejectedValue(new ApiError(409, { detail: tooSoon, code: 'auth.verification_too_soon' }));
    const { wrapper } = setup(null);

    await sendButton(wrapper).trigger('click');
    await flushPromises();

    expect(toasts).toMatchObject([{ kind: 'warning', message: tooSoon }]);
    expect(card(wrapper).findAll('[role="alert"]').some((a) => a.classes().some((c) => c.includes('danger')))).toBe(false);
    expect(sendButton(wrapper).text()).toBe('Mandarme el correo');
  });

  it('si no se puede mandar (sin correo configurado...), lo dice en un aviso flotante de error', async () => {
    vi.spyOn(api.auth, 'resendVerification').mockRejectedValue(new ApiError(503, { detail: 'El correo no está disponible.' }));
    const { wrapper } = setup(null);

    await sendButton(wrapper).trigger('click');
    await flushPromises();

    expect(toasts).toMatchObject([{ kind: 'error', title: 'No se ha podido mandar el correo', message: 'El correo no está disponible.' }]);
  });

  it('al volver a la pestaña (el enlace se abre en otra) mira si ya está verificada y, si lo está, se va', async () => {
    const { account, wrapper } = setup(null);
    const me = vi.spyOn(api.auth, 'me').mockResolvedValue({ ...account, verifiedAt: '2026-12-05T18:00:00Z' });

    window.dispatchEvent(new Event('focus'));
    await flushPromises();

    expect(me).toHaveBeenCalledOnce();
    expect(card(wrapper).exists()).toBe(false);
  });
});
