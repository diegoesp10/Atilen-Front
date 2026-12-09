// --- Cookies y analítica propia ---

export type CookieCategory = 'Necessary' | 'Preferences' | 'Analytics';
export type CookieStorage = 'Cookie' | 'LocalStorage' | 'SessionStorage' | 'ServiceWorker' | 'PushSubscription';

/** Lo que ve cualquiera: para qué sirve cada dato, sin su nombre técnico. */
export interface CookieDto {
  id: string;
  category: CookieCategory;
  storage: CookieStorage;
  provider: string;
  purpose: string;
  duration: string;
  sortOrder: number;
  requiresConsent: boolean;
}

export interface CookiePolicyDto {
  /** Versión vigente: un consentimiento guardado solo vale si es de esta versión. */
  version: string;
  updatedAt: string;
  cookies: CookieDto[];
}

/** El catálogo del administrador: lo mismo más el nombre técnico de cada dato. */
export interface AdminCookieDto extends CookieDto {
  name: string;
}

export interface AdminCookiePolicyDto {
  version: string;
  updatedAt: string;
  cookies: AdminCookieDto[];
}

export type ConsentAction = 'AcceptAll' | 'RejectAll' | 'Custom';

export interface ConsentDto {
  visitorId: string;
  analytics: boolean;
  action: ConsentAction;
  policyVersion: string;
  createdAt: string;
}

export type UpsertCookieRequest = Pick<AdminCookieDto, 'name' | 'category' | 'storage' | 'provider' | 'purpose' | 'duration' | 'sortOrder'>;
