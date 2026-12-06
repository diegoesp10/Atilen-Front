import type { ClubSocialLinksDto } from '@/types/api';

export type SocialNetworkKey = keyof ClubSocialLinksDto;

export interface SocialNetworkInfo {
  key: SocialNetworkKey;
  label: string;
  icon: string;
  /** Lo que se puede escribir en el campo: el enlace del perfil o solo el usuario. */
  placeholder: string;
}

/** Las redes del club en el orden en que salen, con su icono de Font Awesome (los de marca están en src/icons.ts). */
export const SOCIAL_NETWORKS: readonly SocialNetworkInfo[] = [
  { key: 'website', label: 'Web del club', icon: 'globe', placeholder: 'https://www.tuclub.es' },
  { key: 'instagram', label: 'Instagram', icon: 'instagram', placeholder: 'instagram.com/tuclub o @tuclub' },
  { key: 'x', label: 'X', icon: 'x-twitter', placeholder: 'x.com/tuclub o @tuclub' },
  { key: 'facebook', label: 'Facebook', icon: 'facebook', placeholder: 'facebook.com/tuclub' },
  { key: 'tikTok', label: 'TikTok', icon: 'tiktok', placeholder: 'tiktok.com/@tuclub o @tuclub' },
  { key: 'youTube', label: 'YouTube', icon: 'youtube', placeholder: 'youtube.com/@tuclub o @tuclub' },
];

export const EMPTY_SOCIAL_LINKS: ClubSocialLinksDto = { website: null, instagram: null, x: null, facebook: null, tikTok: null, youTube: null };

export interface SocialLink extends SocialNetworkInfo {
  url: string;
  /** Lo que se lee en el enlace: «@tuclub», «tuclub.es»… */
  text: string;
}

/**
 * Las redes que ha puesto el club, en orden. Solo direcciones https: la API ya las guarda así, y cualquier otra cosa
 * (javascript:, http:…) no se enlaza nunca.
 */
export function socialLinkList(links: ClubSocialLinksDto | null | undefined): SocialLink[] {
  if (!links) return [];
  return SOCIAL_NETWORKS.flatMap((network) => {
    const url = safeHttps(links[network.key]);
    return url ? [{ ...network, url: url.href, text: socialLinkText(network.key, url) }] : [];
  });
}

function safeHttps(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

/** El texto corto de cada enlace: el usuario con su arroba en las redes que lo usan y la dirección sin «https://www.» en la web. */
export function socialLinkText(network: SocialNetworkKey, url: URL): string {
  const path = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const host = url.hostname.replace(/^www\./, '');
  switch (network) {
    case 'website':
      return host + (path.length ? `/${path.join('/')}` : '');
    case 'instagram':
    case 'x':
      return path[0] ? `@${path[0]}` : host;
    case 'tikTok':
      return path[0] ?? host;
    case 'youTube':
      if (path[0]?.startsWith('@')) return path[0];
      return path[0] === 'channel' ? 'Canal de YouTube' : (path[1] ?? host);
    case 'facebook':
      if (path[0] === 'profile.php') return 'Página de Facebook';
      return path[0] === 'groups' ? `Grupo ${path[1] ?? ''}`.trim() : (path[0] ?? host);
  }
}
