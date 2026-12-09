// --- Analítica propia ---

export type AnalyticsEventType = 'PageView' | 'Search' | 'Click';
export type AnalyticsEntity = 'Team' | 'Club' | 'Competition' | 'Match' | 'Squad';
export type ClubScope = 'Actor' | 'Subject';

export interface TrackEventDto {
  type: AnalyticsEventType;
  path: string;
  routeName: string | null;
  label: string | null;
  entityType: AnalyticsEntity | null;
  entityId: string | null;
  occurredAt: string;
}

export interface AnalyticsCountDto { key: string; label: string; count: number; visitors: number }
export interface AnalyticsEntityCountDto { type: AnalyticsEntity; id: string; name: string; crestUrl: string | null; count: number; visitors: number }
export interface AnalyticsClubCountDto { clubId: string; name: string; crestUrl: string | null; count: number; visitors: number }

export interface AnalyticsReportDto {
  from: string;
  to: string;
  clubId: string | null;
  scope: ClubScope;
  totals: { pageViews: number; visitors: number; sessions: number; searches: number; clicks: number };
  days: { day: string; pageViews: number; visitors: number }[];
  pages: AnalyticsCountDto[];
  searches: AnalyticsCountDto[];
  clicks: AnalyticsCountDto[];
  entities: AnalyticsEntityCountDto[];
  actors: AnalyticsCountDto[];
  activeClubs: AnalyticsClubCountDto[];
  viewedClubs: AnalyticsClubCountDto[];
  consents: { total: number; acceptAll: number; rejectAll: number; custom: number; withAnalytics: number };
  /** Todos los clubes con cuenta, para el filtro. */
  clubs: AnalyticsClubCountDto[];
}
