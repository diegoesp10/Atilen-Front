import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import VideosAdminPanel from '@/components/admin/VideosAdminPanel.vue';
import VideoAnalysisAdminModal from '@/components/admin/VideoAnalysisAdminModal.vue';
import { adminApi } from '@/api/admin';
import type { AdminVideoAnalysisDto, AdminVideoDto, AdminVideosDto } from '@/types/api';

vi.mock('@/api/admin', () => ({ adminApi: { videos: vi.fn(), videoAnalysis: vi.fn(), videoTicket: vi.fn() } }));

const video = (over: Partial<AdminVideoDto> = {}): AdminVideoDto => ({
  id: 'v1',
  matchId: 'm1',
  squadId: 's1',
  title: 'CD Vallobín vs Club Ejemplo 06-12-2026',
  clubName: 'CD Vallobín',
  teamName: 'CD Vallobín',
  uploadedBy: 'Cuerpo técnico',
  part: 'Full',
  contentType: 'video/mp4',
  status: 'Ready',
  progress: 100,
  sizeBytes: 3 * 1024 ** 3,
  originalSizeBytes: null,
  durationSeconds: 5400,
  height: 1080,
  uploadedAt: '2026-12-06T18:00:00Z',
  views: 2,
  analysis: 'Ready',
  storageKey: 'fakedatos/cd-vallobin/video.mp4',
  processingError: null,
  analysisFailure: null,
  analyzer: 'Ojeador 2.4.0',
  ...over,
});

const list = (videos: AdminVideoDto[]): AdminVideosDto => ({
  storage: { provider: 'r2', location: 'atilen-videos-pruebas/fakedatos', directLinks: true },
  videos,
  totalBytes: videos.reduce((sum, v) => sum + v.sizeBytes, 0),
  savedBytes: 0,
  uploadsInProgress: 0,
  uploadBytes: 0,
});

const failedAnalysis: AdminVideoAnalysisDto = {
  analysisId: 'a2',
  videoId: 'v2',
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
    { stage: 'tracking', seconds: 2820, current: false },
  ],
  diagnostics: {
    attempt: 1,
    capturedAt: '2026-12-08T10:52:00Z',
    text: 'Traceback (most recent call last):\n  File "<analizador>\\tt_analisis\\analizador.py", line 300\nRuntimeError: CUDA out of memory',
  },
};

async function open(videos: AdminVideoDto[]) {
  vi.mocked(adminApi.videos).mockResolvedValue(list(videos));
  const wrapper = mount(VideosAdminPanel, { props: { token: 't' }, global: { stubs: { teleport: true, VideoPlayer: true } } });
  await flushPromises();
  return wrapper;
}

describe('«Vídeos» de la administración: los fallos del Ojeador', () => {
  const videos = [
    video(),
    video({ id: 'v2', title: 'Club Ejemplo vs CD Vallobín 29-11-2026', analysis: 'Failed', analysisFailure: 'Crashed' }),
    video({ id: 'v3', title: 'CD Vallobín vs Otro Club 22-11-2026', analysis: 'Failed', analysisFailure: 'Crashed', analyzer: null }),
    video({ id: 'v4', title: 'Otro Club vs CD Vallobín 15-11-2026', analysis: 'Pending', analysisFailure: 'Download' }),
  ];

  it('cuenta los fallos por causa y por versión del analizador', async () => {
    const wrapper = await open(videos);

    expect(wrapper.text()).toContain('Fallos del Ojeador · 3 vídeos');
    expect(wrapper.text()).toContain('Error del analizador');
    expect(wrapper.text()).toContain('No bajó el vídeo');
    expect(wrapper.text()).toMatch(/Por versión:\s*Ojeador 2\.4\.0 2 · Sin versión 1/);
    expect(wrapper.text()).toContain('Ojeador: Falló · Error del analizador');
  });

  it('sin ningún fallo no enseña el resumen', async () => {
    const wrapper = await open([video()]);

    expect(wrapper.text()).not.toContain('Fallos del Ojeador');
  });

  it('al elegir una causa la lista enseña solo esos vídeos', async () => {
    const wrapper = await open(videos);
    const cause = wrapper.findAll('button').find((b) => b.text().startsWith('No bajó el vídeo'));

    await cause!.trigger('click');

    expect(wrapper.text()).toContain('Otro Club vs CD Vallobín 15-11-2026');
    expect(wrapper.text()).not.toContain('Club Ejemplo vs CD Vallobín 29-11-2026');
    expect(wrapper.text()).toContain('1 de 4');
  });

  it('la insignia del Ojeador abre su análisis por dentro', async () => {
    vi.mocked(adminApi.videoAnalysis).mockResolvedValue(failedAnalysis);
    const wrapper = await open(videos);
    const badge = wrapper.findAll('button').find((b) => b.attributes('title') === 'Ver el análisis de Club Ejemplo vs CD Vallobín 29-11-2026');

    await badge!.trigger('click');
    await flushPromises();

    expect(adminApi.videoAnalysis).toHaveBeenCalledWith('t', 'v2');
    expect(wrapper.findComponent(VideoAnalysisAdminModal).exists()).toBe(true);
  });
});

describe('el análisis de un vídeo por dentro', () => {
  async function modal(value: AdminVideoAnalysisDto) {
    vi.mocked(adminApi.videoAnalysis).mockResolvedValue(value);
    const wrapper = mount(VideoAnalysisAdminModal, {
      props: { token: 't', video: video({ id: value.videoId, analysis: value.status }) },
      global: { stubs: { teleport: true } },
    });
    await flushPromises();
    return wrapper;
  }

  it('dice por qué falló, en qué etapa, cuánto tardó cada una y enseña la salida de error', async () => {
    const wrapper = await modal(failedAnalysis);

    expect(wrapper.text()).toContain('Error del analizador · en «Seguimiento»');
    expect(wrapper.text()).toContain('RuntimeError: CUDA out of memory');
    expect(wrapper.text()).toContain('Bajar el vídeo y arrancar');
    expect(wrapper.text()).toContain('arrancar2 min');
    expect(wrapper.text()).toContain('40 s');
    expect(wrapper.text()).toContain('47 min');
    expect(wrapper.text()).toContain('En total 49 min');
    expect(wrapper.get('pre').text()).toContain('<analizador>\\tt_analisis\\analizador.py');
    expect(wrapper.text()).toContain('gpu@EQUIPO:4242');
  });

  it('uno en marcha enseña la etapa en curso y no habla de fallos', async () => {
    const wrapper = await modal({
      ...failedAnalysis,
      status: 'Running',
      failureCause: null,
      error: null,
      finishedAt: null,
      stages: [
        { stage: 'download', seconds: 30, current: false },
        { stage: 'tracking', seconds: 600, current: true },
      ],
      diagnostics: null,
    });

    expect(wrapper.text()).toContain('Analizándose');
    expect(wrapper.text()).toContain('10 min · en curso');
    expect(wrapper.text()).not.toContain('Salida de error');
    expect(wrapper.find('pre').exists()).toBe(false);
  });
});
