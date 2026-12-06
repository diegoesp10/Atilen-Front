import { describe, expect, it } from 'vitest';
import { EMPTY_SOCIAL_LINKS, socialLinkList } from '@/utils/socialLinks';

describe('redes sociales del club', () => {
  it('salen en orden (web, Instagram, X, Facebook, TikTok, YouTube) con su icono y su usuario', () => {
    const list = socialLinkList({
      youTube: 'https://www.youtube.com/@CDVallobin',
      tikTok: 'https://www.tiktok.com/@cdvallobin',
      facebook: 'https://www.facebook.com/cdvallobin',
      x: 'https://x.com/CDVallobin',
      instagram: 'https://www.instagram.com/cdvallobin',
      website: 'https://www.cdvallobin.es',
    });

    expect(list.map((l) => [l.key, l.icon, l.text])).toEqual([
      ['website', 'globe', 'cdvallobin.es'],
      ['instagram', 'instagram', '@cdvallobin'],
      ['x', 'x-twitter', '@CDVallobin'],
      ['facebook', 'facebook', 'cdvallobin'],
      ['tikTok', 'tiktok', '@cdvallobin'],
      ['youTube', 'youtube', '@CDVallobin'],
    ]);
  });

  it('las direcciones que no llevan usuario dicen qué son', () => {
    const list = socialLinkList({
      ...EMPTY_SOCIAL_LINKS,
      website: 'https://www.cdvallobin.es/escuela',
      facebook: 'https://www.facebook.com/profile.php?id=100064123456789',
      youTube: 'https://www.youtube.com/channel/UC1234567890abcdefghij_-',
    });

    expect(list.map((l) => l.text)).toEqual(['cdvallobin.es/escuela', 'Página de Facebook', 'Canal de YouTube']);
    expect(socialLinkList({ ...EMPTY_SOCIAL_LINKS, facebook: 'https://www.facebook.com/groups/penavallobin' })[0].text).toBe('Grupo penavallobin');
  });

  it('sin redes, o con algo que no es https, no hay nada que enlazar', () => {
    expect(socialLinkList(null)).toEqual([]);
    expect(socialLinkList(EMPTY_SOCIAL_LINKS)).toEqual([]);
    expect(socialLinkList({
      ...EMPTY_SOCIAL_LINKS,
      website: 'javascript:alert(1)',
      instagram: 'http://www.instagram.com/cdvallobin',
      x: 'no es una dirección',
    })).toEqual([]);
  });
});
