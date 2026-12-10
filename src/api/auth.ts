import { http, httpBlob, sessionCall } from './http';
import type {
  AccountDeletionDto,
  AccountDto,
  AccountVerifiedDto,
  AuthResponse,
  ChangePasswordRequest,
  ClubInvitationLookupDto,
  ForgotPasswordRequest,
  LoginRequest,
  PasswordResetLinkDto,
  PasswordStatusDto,
  RegisterRequest,
  RegistrationOptionsDto,
  RequestAccountDeletionRequest,
  ResetPasswordRequest,
  SquadInviteDto,
  VerificationEmailDto,
} from '@/types/api';

export const authApi = {
  register: (body: RegisterRequest) => http<AuthResponse>('/api/auth/register', { method: 'POST', body }),
  invite: (inviteCode: string) => http<SquadInviteDto>(`/api/auth/invite/${encodeURIComponent(inviteCode.trim())}`),
  login: (body: LoginRequest) => http<AuthResponse>('/api/auth/login', { method: 'POST', body }),
  // Al arrancar y al entrar en algunos paneles: dentro de unos segundos vale la misma (tras guardar algo se vuelve a pedir).
  // Sin una sesión que valga, null (204), no un 401: así se comprueba la guardada al abrir la web.
  me: () => http<AccountDto | null>('/api/auth/me', { cacheMs: 10_000 }),
  /** Último cambio de contraseña y si ya se puede volver a cambiar (uno cada 24 h). */
  passwordStatus: () => http<PasswordStatusDto>('/api/auth/password', { silent: true }),
  changePassword: (body: ChangePasswordRequest) => http<AuthResponse>('/api/auth/password', { method: 'PUT', body }),
  /** «Descargar mis datos»: un ZIP con todo lo que Atilen guarda de la cuenta (una descarga cada 5 minutos). */
  exportMyData: () => httpBlob('/api/auth/data'),
  /**
   * «Darme de baja», con la contraseña: la cuenta deja de poder usarse al momento (la API cierra todas sus sesiones) y se
   * borra a los 30 días. Un club con saldo de los pases o un cobro de camino responde 409.
   */
  requestDeletion: (body: RequestAccountDeletionRequest) => http<AccountDeletionDto>('/api/auth/deletion', { method: 'POST', body }),
  /** Cancela la baja pendiente con el email y la contraseña, como al entrar, y abre la sesión. */
  cancelDeletion: (body: LoginRequest) => http<AuthResponse>('/api/auth/deletion/cancel', { method: 'POST', body, anonymous: true }),
  /** Manda el enlace para poner una contraseña nueva: la API responde igual (202) exista o no la cuenta. */
  forgotPassword: (body: ForgotPasswordRequest) =>
    http<null>('/api/auth/password/forgot', { method: 'POST', body, anonymous: true }),
  /** Si el enlace del correo aún vale (sin gastarlo) y de qué cuenta es. El token va en el cuerpo, nunca en la dirección. */
  checkPasswordReset: (token: string) =>
    http<PasswordResetLinkDto>('/api/auth/password/reset/check', { method: 'POST', body: { token }, anonymous: true }),
  /** Pone la contraseña nueva con el enlace: la API cierra todas las sesiones de la cuenta y no abre ninguna. */
  resetPassword: (body: ResetPasswordRequest) =>
    http<null>('/api/auth/password/reset', { method: 'POST', body, anonymous: true }),
  /** Verifica la cuenta con el enlace del correo del alta (sin sesión: se abre desde el programa de correo). */
  verifyAccount: (token: string) =>
    http<AccountVerifiedDto>('/api/auth/verify', { method: 'POST', body: { token }, anonymous: true, silent: true }),
  /** Vuelve a mandar a la cuenta el correo para verificarla (uno cada 2 minutos y 5 al día). */
  resendVerification: () => http<VerificationEmailDto>('/api/auth/verification', { method: 'POST', silent: true }),
  /** Token nuevo con la cookie de la sesión (que se cambia por otra); null si ya no hay sesión que renovar. */
  refresh: () => sessionCall<AuthResponse>('/api/auth/refresh'),
  /** Cierra la sesión en el servidor (con la cookie o, si no llega, con el token que aún vale). */
  logout: (token?: string) => sessionCall<void>('/api/auth/logout', token).then(() => undefined),
  /** Si el alta de clubes exige invitación (beta cerrada). */
  registrationOptions: () => http<RegistrationOptionsDto>('/api/auth/registration-options', { silent: true, cacheMs: 300_000, reference: true }),
  /** Para qué club es una invitación de la beta (404 si no vale). */
  clubInvitation: (code: string) =>
    http<ClubInvitationLookupDto>(`/api/auth/club-invitation/${encodeURIComponent(code.trim())}`, { silent: true }),
};
