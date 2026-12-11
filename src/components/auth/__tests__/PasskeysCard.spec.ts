import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import PasskeysCard from '@/components/auth/PasskeysCard.vue';
import { confirmState, settleConfirm } from '@/composables/useConfirm';
import type { PasskeyDto } from '@/types/api';
import { createPasskey, passkeysSupported } from '@/utils/passkeys';

vi.mock('@/utils/passkeys', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/passkeys')>()),
  passkeysSupported: vi.fn(() => true),
  createPasskey: vi.fn(),
  suggestedPasskeyName: () => 'iPhone',
}));

const phone: PasskeyDto = { id: 'cGhvbmU', name: 'iPhone', createdAt: '2026-12-01T10:00:00Z', synced: true };
const laptop: PasskeyDto = { id: 'bGFwdG9w', name: 'Portátil', createdAt: '2026-11-01T10:00:00Z', synced: false };
const creationOptions = { challenge: 'AQ', rp: { name: 'Atilen' }, user: { id: 'AQ', name: 'a', displayName: 'A' }, pubKeyCredParams: [] };

beforeEach(() => {
  vi.mocked(passkeysSupported).mockReturnValue(true);
  vi.mocked(createPasskey).mockReset();
});

afterEach(() => {
  settleConfirm(false);
  vi.restoreAllMocks();
});

async function mountCard(list: PasskeyDto[] = []) {
  vi.spyOn(api.passkeys, 'list').mockResolvedValue(list);
  const wrapper = mount(PasskeysCard);
  await flushPromises();
  return wrapper;
}

const button = (wrapper: ReturnType<typeof mount>, text: string) => wrapper.findAll('button').find((b) => b.text().includes(text))!;

describe('tarjeta «Entrar con huella o cara»', () => {
  it('lista los dispositivos, con los sincronizados marcados', async () => {
    const wrapper = await mountCard([phone, laptop]);

    const rows = wrapper.findAll('li');
    expect(rows.map((r) => r.text())).toEqual([
      expect.stringContaining('iPhone'),
      expect.stringContaining('Portátil'),
    ]);
    expect(rows[0].text()).toContain('Sincronizada');
    expect(rows[1].text()).not.toContain('Sincronizada');
  });

  it('añade este dispositivo con la contraseña y el nombre propuesto', async () => {
    const options = vi.spyOn(api.passkeys, 'registrationOptions').mockResolvedValue({ challengeId: 'reto', options: creationOptions });
    vi.mocked(createPasskey).mockResolvedValue({ id: 'nuevo' } as never);
    const register = vi.spyOn(api.passkeys, 'register').mockResolvedValue(phone);
    const wrapper = await mountCard();

    await button(wrapper, 'Añadir este dispositivo').trigger('click');
    expect((wrapper.get('#passkey-name').element as HTMLInputElement).value).toBe('iPhone');
    await wrapper.get('#passkey-password').setValue('Secreta-123');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(options).toHaveBeenCalledWith('Secreta-123');
    expect(createPasskey).toHaveBeenCalledWith(creationOptions);
    expect(register).toHaveBeenCalledWith({ challengeId: 'reto', credential: { id: 'nuevo' }, name: 'iPhone' });
    expect(wrapper.text()).toContain('«iPhone» añadido');
    expect(wrapper.find('#passkey-password').exists()).toBe(false);
    expect(wrapper.findAll('li')).toHaveLength(1);
  });

  it('con la contraseña mal, lo dice en el campo y no llama al dispositivo', async () => {
    vi.spyOn(api.passkeys, 'registrationOptions').mockRejectedValue(
      new ApiError(400, { detail: 'Revisa los datos', errors: { password: ['La contraseña actual no es correcta.'] } }),
    );
    const wrapper = await mountCard();

    await button(wrapper, 'Añadir este dispositivo').trigger('click');
    await wrapper.get('#passkey-password').setValue('otra');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('La contraseña actual no es correcta.');
    expect(createPasskey).not.toHaveBeenCalled();
  });

  it('si se cancela en el dispositivo, lo explica sin error', async () => {
    vi.spyOn(api.passkeys, 'registrationOptions').mockResolvedValue({ challengeId: 'reto', options: creationOptions });
    vi.mocked(createPasskey).mockRejectedValue(new DOMException('cancelado', 'NotAllowedError'));
    const register = vi.spyOn(api.passkeys, 'register');
    const wrapper = await mountCard();

    await button(wrapper, 'Añadir este dispositivo').trigger('click');
    await wrapper.get('#passkey-password').setValue('Secreta-123');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('No se ha añadido: se ha cancelado o ha pasado el tiempo.');
    expect(register).not.toHaveBeenCalled();
  });

  it('quitar pide confirmación y avisa de que la contraseña sigue valiendo', async () => {
    const remove = vi.spyOn(api.passkeys, 'remove').mockResolvedValue(null);
    const wrapper = await mountCard([phone, laptop]);

    await button(wrapper, 'Quitar').trigger('click');
    expect(confirmState).toMatchObject({ open: true, title: '¿Quitar «iPhone»?', danger: true });
    expect(confirmState.message).toContain('sincronizada');
    settleConfirm(true);
    await flushPromises();

    expect(remove).toHaveBeenCalledWith(phone.id);
    expect(wrapper.findAll('li').map((r) => r.text())).toEqual([expect.stringContaining('Portátil')]);
  });

  it('cambia el nombre', async () => {
    const rename = vi.spyOn(api.passkeys, 'rename').mockResolvedValue({ ...laptop, name: 'Portátil del club' });
    const wrapper = await mountCard([laptop]);

    await button(wrapper, 'Nombre').trigger('click');
    await wrapper.get(`#passkey-${laptop.id}`).setValue('  Portátil del club ');
    await wrapper.get('li form').trigger('submit');
    await flushPromises();

    expect(rename).toHaveBeenCalledWith(laptop.id, 'Portátil del club');
    expect(wrapper.get('li').text()).toContain('Portátil del club');
  });

  it('en un navegador sin passkeys enseña los que hay, pero no deja añadir', async () => {
    vi.mocked(passkeysSupported).mockReturnValue(false);
    const wrapper = await mountCard([phone]);

    expect(wrapper.text()).toContain('Este navegador no permite entrar con huella o cara');
    expect(button(wrapper, 'Añadir este dispositivo')).toBeUndefined();
    expect(wrapper.findAll('li')).toHaveLength(1);
  });
});
