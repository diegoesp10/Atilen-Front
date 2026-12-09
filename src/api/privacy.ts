import { http } from './http';
import type { ConsentAction, ConsentDto, CookiePolicyDto } from '@/types/api';

export const privacyApi = {
  /** Política de cookies vigente con su catálogo. */
  cookies: () => http<CookiePolicyDto>('/api/cookies', { silent: true }),
  consent: (visitorId: string, action: ConsentAction, analytics: boolean) =>
    http<ConsentDto>('/api/cookies/consent', { method: 'POST', body: { visitorId, action, analytics }, silent: true, keepCache: true }),
};
