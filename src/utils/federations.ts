import type { CommunitySource, FederationDto } from '@/types/federations';

/** De dónde sale la comunidad de un equipo, dicho para quien la ve (va detrás del botón «i»). */
export const communitySourceText: Record<CommunitySource, string> = {
  Club: 'La comunidad la ha elegido el club en su configuración.',
  Province: 'La comunidad sale de la provincia del equipo en su ficha de la federación; el club la puede cambiar en su configuración.',
  League: 'La comunidad sale de la liga en la que juega el equipo; el club la puede cambiar en su configuración.',
  Default: 'No consta de qué comunidad es el equipo, así que sale Asturias; el club la puede cambiar en su configuración.',
};

/** «la Federación Nacional» o «la federación de Asturias», para meterlo en una frase. */
export const federationInSentence = (federation: FederationDto | null | undefined) =>
  !federation ? 'la federación' : federation.community ? `la federación de ${federation.name}` : 'la Federación Nacional';
