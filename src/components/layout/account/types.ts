import type { RouteLocationRaw } from 'vue-router';

/** Una opción propia de cada cuenta en su menú (Mi perfil, Configuración, Actualizar…): un enlace o una acción. */
export interface AccountMenuEntry {
  label: string;
  to?: RouteLocationRaw;
  action?: () => void;
}
