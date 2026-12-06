import type { ChoiceOption } from '@/components/ui/choice';
import type { ThemePreference } from '@/stores/settings';

/** Los temas que se pueden elegir, en el orden en que salen en «Apariencia» (configuración y menú de la cuenta). */
export const THEME_OPTIONS: readonly ChoiceOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
  { value: 'system', label: 'Como el sistema', icon: 'desktop' },
];

/**
 * Idiomas de la interfaz. De momento solo el español: el menú de la cuenta ya enseña «Idioma» con esta lista. Otro idioma
 * se añade aquí cuando sus textos estén traducidos, junto con guardar la elección en el dispositivo (una preferencia más,
 * que tendrá que figurar en la política de cookies).
 */
export type LanguageCode = 'es';

export const LANGUAGE_OPTIONS: readonly ChoiceOption<LanguageCode>[] = [{ value: 'es', label: 'Español' }];

export const CURRENT_LANGUAGE: LanguageCode = 'es';
