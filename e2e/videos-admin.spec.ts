import { expect, test } from '@playwright/test';
import { fakeJwt, mockApi } from './support/mockApi';

// La página «Vídeos» de la administración con los fallos del Ojeador: cuántos fallan por cada causa, la lista filtrada
// por una y el análisis de un vídeo por dentro (tiempo de cada etapa y salida de error), con la API simulada.
const video = (overrides: Record<string, unknown>) => ({
  id: 'v-listo',
  matchId: 'm-1',
  squadId: 's-1',
  title: 'CD Vallobín vs Real Titánico 06-12-2026',
  clubName: 'CD Vallobín',
  teamName: 'CD Vallobín',
  uploadedBy: 'Abel Pablo',
  part: 'Full',
  contentType: 'video/mp4',
  status: 'Ready',
  progress: 100,
  sizeBytes: 2_400_000_000,
  originalSizeBytes: 3_900_000_000,
  durationSeconds: 5_520,
  height: 1080,
  uploadedAt: '2026-12-06T18:00:00Z',
  views: 3,
  analysis: 'Ready',
  storageKey: 'fakedatos/videos/v-listo.mp4',
  processingError: null,
  analysisFailure: null,
  analyzer: 'Ojeador 2.4.0',
  ...overrides,
});

const videos = [
  video({}),
  video({ id: 'v-cuda', title: 'Real Titánico vs CD Vallobín 29-11-2026', analysis: 'Failed', analysisFailure: 'Crashed' }),
  video({ id: 'v-bajada', title: 'CD Vallobín vs Atlético Ejemplo 22-11-2026', analysis: 'Pending', analysisFailure: 'Download', analyzer: null }),
];

const analysis = {
  analysisId: 'a-cuda',
  videoId: 'v-cuda',
  status: 'Failed',
  progress: 41,
  attempts: 1,
  analyzer: 'Ojeador 2.4.0',
  failureCause: 'Crashed',
  error: 'El analizador devolvió 1: RuntimeError: CUDA out of memory',
  requestedAt: '2026-12-08T10:00:00Z',
  startedAt: '2026-12-08T10:00:05Z',
  finishedAt: '2026-12-08T10:52:00Z',
  pausedSeconds: 0,
  workerId: 'gpu@EQUIPO:4242',
  stages: [
    { stage: 'download', seconds: 95, current: false },
    { stage: 'models', seconds: 40, current: false },
    { stage: 'teams', seconds: 260, current: false },
    { stage: 'tracking', seconds: 2_720, current: false },
  ],
  diagnostics: {
    attempt: 1,
    capturedAt: '2026-12-08T10:52:00Z',
    text: 'Traceback (most recent call last):\n  File "<analizador>\\tt_analisis\\analizador.py", line 300, in analizar\nRuntimeError: CUDA out of memory',
  },
};

test('el administrador ve por qué falla el Ojeador y abre el análisis de un vídeo', async ({ page }) => {
  const session = { token: fakeJwt({ role: 'Admin' }), userName: 'admin', expiresAt: new Date(Date.now() + 3_600_000).toISOString() };
  await page.addInitScript((value) => sessionStorage.setItem('tt.admin-session', value), JSON.stringify(session));
  const api = await mockApi(page, {
    'GET /api/admin/jobs': () => ({ jobs: [], sources: [], runs: [], requests: [], generatedAt: new Date().toISOString(), ingester: null }),
    'GET /media/admin/videos': () => ({
      storage: { provider: 'r2', location: 'atilen-videos-pruebas/fakedatos', directLinks: true },
      videos,
      totalBytes: 7_200_000_000,
      savedBytes: 4_500_000_000,
      uploadsInProgress: 0,
      uploadBytes: 0,
    }),
    'GET /media/admin/videos/:id/analysis': (_call, { id }) => ({ ...analysis, videoId: id }),
  });

  await page.goto('/jobs');
  // Las pestañas de la administración no caben: van en su menú.
  await page.getByRole('button', { name: 'Trabajos y scrapeos' }).click();
  await page.getByRole('button', { name: 'Vídeos', exact: true }).click();

  const heading = page.getByRole('heading', { name: /Fallos del Ojeador/ });
  await expect(heading).toHaveText('Fallos del Ojeador · 2 vídeos');
  const failures = heading.locator('xpath=ancestor::section[1]');
  await expect(failures).toContainText('Ojeador 2.4.0 1 · Sin versión 1');

  // Una causa deja en la lista solo sus vídeos.
  await failures.getByRole('radio', { name: /No bajó el vídeo/ }).click();
  await expect(page.getByText('CD Vallobín vs Atlético Ejemplo 22-11-2026')).toBeVisible();
  await expect(page.getByText('Real Titánico vs CD Vallobín 29-11-2026')).toHaveCount(0);
  await failures.getByRole('radio', { name: /Todas/ }).click();

  await page.getByTitle('Ver el análisis de Real Titánico vs CD Vallobín 29-11-2026').click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Error del analizador · en «Seguimiento»');
  await expect(dialog).toContainText('Bajar el vídeo y arrancar');
  await expect(dialog).toContainText('En total 52 min');
  await expect(dialog.locator('pre')).toContainText('RuntimeError: CUDA out of memory');
  await expect(dialog.getByRole('button', { name: 'Copiar' })).toBeVisible();
  expect(api.callsTo('GET /media/admin/videos/v-cuda/analysis')).toHaveLength(1);
});
