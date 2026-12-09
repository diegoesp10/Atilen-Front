import type { CompetitionLevel } from '@/types/api';

// --- Niveles de las competiciones ---

export const levelLabels: Record<CompetitionLevel, string> = {
  Professional: 'Profesional',
  National: 'Nacional',
  Regional: 'Regional',
  Cup: 'Copas',
  Youth: 'Fútbol base',
  Other: 'Otras',
};

/** El nivel de una liga para leer; las regionales, con su comunidad cuando se sabe: «Regional · Asturias». */
export function levelLabel(level: CompetitionLevel, territory?: string | null): string {
  return level === 'Regional' && territory ? `Regional · ${territory}` : levelLabels[level];
}

/**
 * Orden de presentación de los niveles: primero donde juega el fútbol amateur asturiano. Por ahora la app es solo para
 * equipos de categoría absoluta, así que las ligas de fútbol base no se enseñan aunque llegaran a cargarse.
 */
export const levelOrder: CompetitionLevel[] = ['National', 'Regional', 'Professional', 'Cup', 'Other'];
