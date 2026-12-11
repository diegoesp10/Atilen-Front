/** Estado de una solicitud de piloto: nueva, contactada, invitada (con su invitación) o descartada. */
export type PilotRequestStatus = 'New' | 'Contacted' | 'Invited' | 'Discarded';

/** Lo que manda el formulario público /piloto. website es la trampa para robots: siempre vacío. */
export interface PilotRequestForm {
  clubName: string;
  contactName: string;
  role: string | null;
  email: string;
  phone: string | null;
  teams: string | null;
  message: string | null;
  website: string;
}

/** Una solicitud de piloto en la administración; invitationCode, el de la invitación creada desde ella. */
export interface PilotRequestDto {
  id: string;
  clubName: string;
  contactName: string;
  role: string | null;
  email: string;
  phone: string | null;
  teams: string | null;
  message: string | null;
  status: PilotRequestStatus;
  createdAt: string;
  handledAt: string | null;
  invitationId: string | null;
  invitationCode: string | null;
}
