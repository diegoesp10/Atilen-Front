import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ClubSocialLinks from '@/components/clubs/ClubSocialLinks.vue';
import { EMPTY_SOCIAL_LINKS } from '@/utils/socialLinks';

describe('redes sociales del club en su ficha pública', () => {
  it('cada red es un enlace a su perfil con su icono de marca, que se abre en otra pestaña sin pasarle nada', () => {
    const wrapper = mount(ClubSocialLinks, {
      props: { links: { ...EMPTY_SOCIAL_LINKS, instagram: 'https://www.instagram.com/cdvallobin', youTube: 'https://www.youtube.com/@CDVallobin' } },
    });

    const links = wrapper.findAll('a');
    expect(links.map((a) => a.attributes('href'))).toEqual(['https://www.instagram.com/cdvallobin', 'https://www.youtube.com/@CDVallobin']);
    for (const a of links) {
      expect(a.attributes('target')).toBe('_blank');
      expect(a.attributes('rel')).toBe('noopener noreferrer');
    }
    expect(links[0].attributes('aria-label')).toBe('Instagram: @cdvallobin (se abre en otra pestaña)');
    expect(wrapper.findAll('[data-icon]').map((i) => i.attributes('data-icon'))).toEqual(['instagram', 'youtube']);
  });

  it('si el club no ha puesto ninguna, no sale nada', () => {
    expect(mount(ClubSocialLinks, { props: { links: null } }).find('ul').exists()).toBe(false);
    expect(mount(ClubSocialLinks, { props: { links: EMPTY_SOCIAL_LINKS } }).find('ul').exists()).toBe(false);
  });
});
