import { http } from './http';
import type { CoachDto, CoachProfileDto } from '@/types/api';

/** Técnicos: su perfil (lo ve cualquier cuenta con sesión), su foto y los códigos de acceso que les entrega su club. */
export const coachesApi = {
  redeem: (accessCode: string) => http<CoachDto>('/api/coaches/me/appointments/redeem', { method: 'POST', body: { accessCode } }),
  profile: (coachId: string) => http<CoachProfileDto>(`/api/coaches/${coachId}`),
  uploadPhoto: (file: File) => {
    const body = new FormData();
    body.append('file', file, file.name);
    return http<CoachDto>('/api/coaches/me/photo', { method: 'PUT', body });
  },
  deletePhoto: () => http<CoachDto>('/api/coaches/me/photo', { method: 'DELETE' }),
};
