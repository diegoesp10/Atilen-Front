import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import ClubSocialLinksCard from '@/components/settings/ClubSocialLinksCard.vue';
import { useAuthStore } from '@/stores/auth';
import { clubAccount, storeSession } from '@/test/factories';
import type { ClubSocialLinksDto } from '@/types/api';
import { EMPTY_SOCIAL_LINKS } from '@/utils/socialLinks';

enableAutoUnmount(afterEach);

function setup(socialLinks: ClubSocialLinksDto | null = null) {
  const account = clubAccount();
  account.club = { ...account.club!, socialLinks };
  storeSession({ account });
  const wrapper = mount(ClubSocialLinksCard, { global: { stubs: { teleport: true, RouterLink: { template: '<a><slot /></a>' } } } });
  return { wrapper, auth: useAuthStore() };
}

const field = (wrapper: ReturnType<typeof setup>['wrapper'], key: string) => wrapper.get<HTMLInputElement>(`#club-social-${key}`);
const saveButton = (wrapper: ReturnType<typeof setup>['wrapper']) => wrapper.get('button[type="submit"]');

describe('«Redes sociales» del perfil del club', () => {
  it('tiene un campo por red con lo que el club ya tiene guardado y lo enseña como en su ficha', () => {
    const { wrapper } = setup({ ...EMPTY_SOCIAL_LINKS, instagram: 'https://www.instagram.com/cdvallobin' });

    expect(wrapper.findAll('input').map((i) => i.attributes('id'))).toEqual([
      'club-social-website', 'club-social-instagram', 'club-social-x', 'club-social-facebook', 'club-social-tikTok', 'club-social-youTube',
    ]);
    expect(field(wrapper, 'instagram').element.value).toBe('https://www.instagram.com/cdvallobin');
    expect(wrapper.get('a[target="_blank"]').attributes('href')).toBe('https://www.instagram.com/cdvallobin');
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined();
  });

  it('guarda lo escrito, se queda con la dirección que devuelve la API y la pone en la cuenta', async () => {
    const saved: ClubSocialLinksDto = { ...EMPTY_SOCIAL_LINKS, website: 'https://www.cdvallobin.es', x: 'https://x.com/CDVallobin' };
    const put = vi.spyOn(api.clubs, 'setSocialLinks').mockResolvedValue(saved);
    const { wrapper, auth } = setup();

    await field(wrapper, 'website').setValue('  www.cdvallobin.es ');
    await field(wrapper, 'x').setValue('@CDVallobin');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(put).toHaveBeenCalledWith({ ...EMPTY_SOCIAL_LINKS, website: 'www.cdvallobin.es', x: '@CDVallobin' });
    expect(field(wrapper, 'x').element.value).toBe('https://x.com/CDVallobin');
    expect(auth.club?.socialLinks).toEqual(saved);
    expect(wrapper.text()).toContain('Guardadas: ya salen en la ficha de tus equipos.');
    expect(wrapper.findAll('a[target="_blank"]').map((a) => a.text())).toEqual(['cdvallobin.es', '@CDVallobin']);
  });

  it('cada error sale debajo de su campo, que queda marcado', async () => {
    vi.spyOn(api.clubs, 'setSocialLinks').mockRejectedValue(new ApiError(400, {
      title: 'Datos no válidos',
      errors: { facebook: ['Eso no es un perfil de Facebook: pega el enlace de vuestro perfil (https://…) o escribe solo el usuario.'] },
    }));
    const { wrapper } = setup();

    await field(wrapper, 'facebook').setValue('https://www.instagram.com/cdvallobin');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(field(wrapper, 'facebook').attributes('aria-invalid')).toBe('true');
    expect(wrapper.get('#club-social-facebook-error').text()).toContain('Eso no es un perfil de Facebook');
    expect(field(wrapper, 'instagram').attributes('aria-invalid')).toBeUndefined();
  });
});
