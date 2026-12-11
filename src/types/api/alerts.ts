// --- Avisos del club (la campanita; solo cuentas de club) ---

/**
 * MatchCallUp y MatchNotCalledUp son de partidos (convocatoria, que el jugador firma); TrainingCall (citación al jugador,
 * o cambio o anulación de una sesión) y TrainingAbsence (el jugador avisa de que falta), de entrenamientos. CallUpShort
 * (al cuerpo técnico y al club): la convocatoria se ha enviado sin llegar al número de convocados. InjuryProposal (al
 * cuerpo técnico y al club): la crónica de un partido cuenta que un jugador se lesionó, para registrarlo o descartarlo.
 * CallUpDue (al cuerpo técnico y al club): el día antes del partido, su convocatoria sigue sin enviar; se resuelve al
 * enviarla o al empezar el partido. PassRequestAnswered (a quien pidió un pase, tenga club o no): el club ha aceptado o
 * rechazado su solicitud. PassReceived (a la cuenta a la que un club o un técnico manda un pase sin que lo pidiera): le
 * espera en «Mis pases», en «Por canjear»; se resuelve al canjearlo o si se lo retiran. VideoStorageLow (al club): sus
 * vídeos han pasado del 80 % o del 95 % de su espacio de vídeo, o un vídeo no ha cabido; se resuelve al bajar de ese nivel o
 * al cambiar el espacio. MatchReschedule (al club y al cuerpo técnico de los dos equipos): una propuesta de cambio de
 * horario, un mensaje, el acuerdo, su envío a la federación o que el calendario lo recoja; cada aviso sustituye al anterior.
 * HighlightReceived (al jugador): el cuerpo técnico le ha mandado una jugada destacada; ya la tiene en «Mis jugadas».
 * HighlightCoverEnded (al jugador): ha dejado el club y sus jugadas pasan a su cuenta; las conserva, pero el club ya no se
 * las cubre y para guardar más necesita su licencia. OfficialSheetArrived (al club y al cuerpo técnico de los dos equipos,
 * por igual): ha llegado el acta oficial cerrada de un partido, con lo que dice el comparador frente al acta interna.
 */
export type AlertKind =
  | 'LicenseExpiring'
  | 'PassRequest'
  | 'MatchCallUp'
  | 'MatchNotCalledUp'
  | 'TrainingCall'
  | 'TrainingAbsence'
  | 'CallUpShort'
  | 'LeagueSuspension'
  | 'InjuryProposal'
  | 'CallUpDue'
  | 'PassRequestAnswered'
  | 'PassReceived'
  | 'VideoStorageLow'
  | 'MatchReschedule'
  | 'HighlightReceived'
  | 'HighlightCoverEnded'
  | 'OfficialSheetArrived';

export interface AlertDto {
  id: string;
  kind: AlertKind;
  title: string;
  message: string;
  /** Ruta del frontal a la que lleva el aviso. */
  link: string | null;
  /** Día al que se refiere: el último con acceso, en los de caducidad. */
  dueOn: string | null;
  createdAt: string;
  /** Ya se vio en la campanita: deja de contar y pasa a «Anteriores». */
  seen: boolean;
  read: boolean;
  /** Ya no aplica (por ejemplo, el club reactivó la renovación). */
  resolved: boolean;
}

export interface ClubAlertsDto {
  /** Avisos nuevos (sin ver y vigentes): el número de la campanita. */
  unread: number;
  alerts: AlertDto[];
  /** Huella de la campanita: mientras el latido de la sesión traiga la misma, no hace falta volver a pedirlos. */
  stamp: string;
}

/** Respuesta del latido de la sesión (POST /api/presence). */
export interface PresencePulseDto {
  alertsStamp: string;
}

// --- Notificaciones push de los avisos ---

/** Si el servidor manda notificaciones push (tiene claves VAPID) y la clave pública con la que se suscribe el navegador. */
export interface PushConfigDto {
  available: boolean;
  publicKey: string | null;
}

/** Un tipo de aviso que puede llegar a la cuenta como notificación; silenciado, sigue llegando a la campanita. */
export interface PushKindDto {
  kind: AlertKind;
  label: string;
  description: string;
  enabled: boolean;
}

/** Un navegador que recibe las notificaciones de la cuenta (su suscripción no sale de la API). */
export interface PushDeviceDto {
  id: string;
  label: string;
  createdAt: string;
  lastPushAt: string | null;
}

export interface PushSettingsDto {
  available: boolean;
  publicKey: string | null;
  kinds: PushKindDto[];
  devices: PushDeviceDto[];
}

/** La suscripción de PushManager.subscribe: la dirección del servicio push y las claves para cifrar (keys.p256dh y keys.auth). */
export interface PushSubscriptionRequest {
  endpoint: string;
  p256dh: string;
  auth: string;
  label: string | null;
}

/** La suscripción de este navegador con su secreto (keys.auth), que prueba que es de quien la manda. */
export interface PushDeviceRequest {
  endpoint: string;
  auth: string;
}

export interface PushRenewRequest {
  oldEndpoint: string;
  oldAuth: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Mine: recibe las de esta cuenta. Released: eran de otra cuenta y se ha desvinculado. Unknown: el servidor no la tiene. */
export type PushDeviceState = 'Mine' | 'Released' | 'Unknown';

export interface PushDeviceCheckDto {
  state: PushDeviceState;
  deviceId: string | null;
}

export interface PushTestDto {
  delivered: boolean;
  removed: boolean;
}
