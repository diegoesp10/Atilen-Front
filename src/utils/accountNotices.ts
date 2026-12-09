import type { ClubLicenseDto } from '@/types/api';
import { formatDate } from '@/utils/format';

/** Lo que se puede hacer desde el propio aviso, sin salir de la campanita. */
export type AccountNoticeAction = 'resend-verification';

/**
 * Aviso de la campanita que no guarda el servidor: sale del estado de la cuenta (sin verificar, la prueba del club a punto
 * de acabar) mientras siga aplicando y se va solo cuando deja de aplicar. Va arriba, antes que los del servidor. Pulsarlo
 * lleva a su ficha en «Avisos» (alertsPageFor(key)), con lo que hay que hacer paso a paso.
 */
export interface AccountNotice {
  /** Lo identifica para saber si ya se ha visto: cambia si cambia lo que avisa (otra fecha de fin). */
  key: string;
  icon: string;
  /** De qué es, como la etiqueta de los avisos del servidor. */
  label: string;
  title: string;
  message: string;
  /** Lo que hay que hacer, paso a paso: en su ficha de la página «Avisos». */
  steps: string[];
  /** La explicación, tras el botón «i». */
  help?: { label: string; text: string };
  action?: AccountNoticeAction;
}

// Avisar de que la prueba del club acaba: la semana de antes, como hacía la banda de la cabecera.
export const LICENSE_ENDING_NOTICE_DAYS = 7;

export const VERIFICATION_HELP =
  'Darse de alta no basta: la cuenta queda verificada cuando abres el enlace del correo con el que te diste de alta. ' +
  'Desde entonces tu nombre sale con la insignia de verificado y desde cuándo lo estás, para que todos sepan que eres tú ' +
  'y que estás dentro de Atilen. El enlace dura 7 días y deja de valer si cambias la contraseña; si no te llegó, mira en ' +
  'el correo no deseado o pide otro (como mucho uno cada 2 minutos y 5 al día).';

/** «Verifica tu cuenta»: a qué correo se mandó el enlace (el último que se pidió o, si no, el del alta) y pedir otro. */
export function verificationNotice(email: string | null, sentTo: string | null): AccountNotice {
  const message = sentTo
    ? `Te hemos mandado el correo a ${sentTo}: abre el enlace para verificar tu cuenta.`
    : `Abre el enlace del correo que te mandamos al darte de alta${email ? ` a ${email}` : ''}.`;
  return {
    key: 'verify-account',
    icon: 'envelope',
    label: 'Cuenta · verificación',
    title: 'Verifica tu cuenta',
    message,
    steps: [
      `Abre el correo de Atilen que te llegó a ${sentTo ?? email ?? 'tu correo'}.`,
      'Pulsa su enlace: la cuenta queda verificada al momento.',
      'Si no lo encuentras, mira en el correo no deseado o pide otro aquí mismo.',
    ],
    help: { label: 'Por qué hay que verificar la cuenta', text: VERIFICATION_HELP },
    action: 'resend-verification',
  };
}

const when = (days: number) => (days <= 0 ? 'hoy' : days === 1 ? 'mañana' : `en ${days} días`);

/**
 * La prueba de la licencia del club acaba en una semana o menos y no se ha contratado: al cuerpo técnico y a los jugadores,
 * para que se lo recuerden a su club. Al club (y a quien tiene licencia individual) le avisa el servidor, con sus días.
 */
export function licenseEndingNotices(licenses: readonly ClubLicenseDto[]): AccountNotice[] {
  return licenses
    .filter((l) => l.status === 'Trial' && l.daysLeft <= LICENSE_ENDING_NOTICE_DAYS && !l.autoRenew)
    .map((l) => {
      const teams = l.teams.map((t) => t.teamName).join(', ');
      const until = formatDate(l.validUntil);
      const whose = teams ? `de ${teams}` : 'de tus equipos';
      return {
        key: `license-ending:${l.clubId}:${l.validUntil}`,
        icon: 'credit-card',
        label: 'Licencia · tu club',
        title: `La prueba de ${l.clubName} acaba ${when(l.daysLeft)}`,
        message: `${teams ? `Cubre a ${teams} hasta el ${until}.` : `Vale hasta el ${until}.`} Recuérdaselo a tu club para no perder el acceso.`,
        steps: [
          `Recuérdale a ${l.clubName} que contrate la licencia antes del ${until}.`,
          `Si no la contrata, dejarás de ver los datos privados ${whose} hasta que lo haga.`,
        ],
      };
    });
}
