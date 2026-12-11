import { http } from './http';
import type { PilotRequestForm } from '@/types/api';

export const pilotApi = {
  /** Pedir el piloto sin cuenta: responde igual siempre (202); 429 si se mandan muchas seguidas. */
  submit: (form: PilotRequestForm) => http<null>('/api/pilot-requests', { method: 'POST', body: form, anonymous: true }),
};
