import { http, httpBlob } from './http';
import type { CoachDto, CoachProfileDto, CoachQualificationDto, QualificationDocumentDto, QualificationRequest } from '@/types/api';

/**
 * Técnicos: su perfil (lo ve cualquier cuenta con sesión), su foto, sus titulaciones y los códigos de acceso que les
 * entrega su club. Lo que cambia una titulación devuelve todas las suyas, ya en el orden del perfil.
 */
export const coachesApi = {
  redeem: (accessCode: string) => http<CoachDto>('/api/coaches/me/appointments/redeem', { method: 'POST', body: { accessCode } }),
  profile: (coachId: string) => http<CoachProfileDto>(`/api/coaches/${coachId}`),
  uploadPhoto: (file: File) => {
    const body = new FormData();
    body.append('file', file, file.name);
    return http<CoachDto>('/api/coaches/me/photo', { method: 'PUT', body });
  },
  deletePhoto: () => http<CoachDto>('/api/coaches/me/photo', { method: 'DELETE' }),

  addQualification: (request: QualificationRequest) =>
    http<CoachQualificationDto[]>('/api/coaches/me/qualifications', { method: 'POST', body: request }),
  updateQualification: (id: string, request: QualificationRequest) =>
    http<CoachQualificationDto[]>(`/api/coaches/me/qualifications/${id}`, { method: 'PUT', body: request }),
  deleteQualification: (id: string) => http<CoachQualificationDto[]>(`/api/coaches/me/qualifications/${id}`, { method: 'DELETE' }),
  uploadQualificationDocument: (id: string, file: File) => {
    const body = new FormData();
    body.append('file', file, file.name);
    return http<CoachQualificationDto[]>(`/api/coaches/me/qualifications/${id}/document`, { method: 'PUT', body });
  },
  deleteQualificationDocument: (id: string) =>
    http<CoachQualificationDto[]>(`/api/coaches/me/qualifications/${id}/document`, { method: 'DELETE' }),
  /** Por la dirección que trae el propio documento, con la sesión (un enlace normal no manda el token). */
  qualificationDocumentFile: (document: QualificationDocumentDto) => httpBlob(document.url),
};
