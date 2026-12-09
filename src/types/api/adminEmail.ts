// --- Administración: envío de correo ---

/**
 * Cómo está configurado el envío de correo (pestaña «Correo» de la administración). folder: no sale ninguno, se guardan
 * en la carpeta del servidor; test: pruebas, solo salen los de onlyTo; live: salen todos.
 */
export interface EmailSetupDto {
  mode: 'folder' | 'test' | 'live';
  server: string | null;
  sender: string;
  replyTo: string | null;
  onlyTo: string[];
  hasCredentials: boolean;
  problem: string | null;
}

export type EmailOutcome = 'Sent' | 'Saved' | 'Failed';

/** Lo que ha pasado con el ejemplo de un correo de la app al mandar la prueba. */
export interface EmailTestResultDto {
  template: string;
  subject: string;
  outcome: EmailOutcome;
  detail: string;
}

export interface EmailTestDto {
  to: string;
  results: EmailTestResultDto[];
}
