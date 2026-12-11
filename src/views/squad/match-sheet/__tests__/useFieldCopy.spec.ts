import { effectScope, ref, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { coachAccount } from '@/test/factories';
import type { MatchSheetDto } from '@/types/api';
import { clearFieldFiles, prepareFieldFiles } from '@/utils/fieldFiles';
import { forgetSheetCopies } from '@/utils/sheetCopies';
import { useFieldCopy } from '../useFieldCopy';

vi.mock('@/utils/fieldFiles', () => ({ prepareFieldFiles: vi.fn(async () => true), clearFieldFiles: vi.fn(async () => true) }));

const ids = { squadId: 'squad-1', matchId: 'match-1' };
const COPY = 'tt.sheet.copy.squad-1.match-1';
const sheet = (goals = 0) => ({ canEdit: true, entries: [{ goals }] }) as unknown as MatchSheetDto;
const offline = new ApiError(0, { title: 'Sin conexión', detail: 'No hemos podido conectar con Atilen.' });

let scope = effectScope();
function mount() {
  scope = effectScope();
  const data = shallowRef<MatchSheetDto | null>(null);
  const unsent = ref(false);
  const copy = scope.run(() => useFieldCopy(ids))!;
  scope.run(() => copy.track(data, unsent));
  return { data, unsent, copy };
}

beforeEach(() => {
  useAuthStore().setAccount(coachAccount());
  vi.mocked(prepareFieldFiles).mockClear();
  vi.mocked(clearFieldFiles).mockClear();
});

afterEach(() => scope.stop());

describe('acta interna para el campo', () => {
  it('«Preparar para el campo» guarda la copia y la app; sin conexión, la página se abre con ella', async () => {
    const online = mount();
    online.data.value = sheet(2);
    await online.copy.prepare();

    expect(prepareFieldFiles).toHaveBeenCalled();
    expect(online.copy.prepareResult.value).toBe('ready');
    expect(JSON.parse(localStorage.getItem(COPY)!)).toMatchObject({ kept: true, sheet: sheet(2) });
    scope.stop();

    vi.spyOn(api.squads, 'sheet').mockRejectedValue(offline);
    const again = mount();

    expect(await again.copy.loadSheet()).toEqual(sheet(2));
    expect(again.copy.offlineSince.value).not.toBeNull();
  });

  it('antes del partido, quien la escribirá también la prepara; quien solo la lee, no', async () => {
    const before = { canEdit: false, opensAt: '2026-12-13T16:30:00Z', entries: [] } as unknown as MatchSheetDto;
    const coach = mount();
    coach.data.value = before;
    await coach.copy.prepare();

    expect(coach.copy.prepareResult.value).toBe('ready');
    expect(JSON.parse(localStorage.getItem(COPY)!)).toMatchObject({ kept: true, sheet: before });
    coach.copy.forget();
    scope.stop();

    const reader = mount();
    reader.data.value = { canEdit: false, opensAt: null, entries: [] } as unknown as MatchSheetDto;
    await reader.copy.prepare();

    expect(reader.copy.prepareResult.value).toBeNull();
    expect(localStorage.getItem(COPY)).toBeNull();
  });

  it('si el navegador no deja guardar la app, no queda como preparada', async () => {
    vi.mocked(prepareFieldFiles).mockResolvedValueOnce(false);
    const { data, copy } = mount();
    data.value = sheet(2);

    await copy.prepare();

    expect(copy.prepareResult.value).toBe('failed');
    expect(copy.copy.value).toBeNull();
    expect(localStorage.getItem(COPY)).toBeNull();
  });

  it('sin copia, sin conexión sigue siendo un error; y la copia de otra cuenta no vale', async () => {
    vi.spyOn(api.squads, 'sheet').mockRejectedValue(offline);
    localStorage.setItem(COPY, JSON.stringify({ owner: 'otra', savedAt: '2026-12-01T10:00:00Z', kept: true, sheet: sheet() }));

    await expect(mount().copy.loadSheet()).rejects.toBe(offline);
  });

  it('con algo sin enviar se guarda sola, y al enviarse todo se borra con la app guardada', async () => {
    const { data, unsent, copy } = mount();
    data.value = sheet(1);
    unsent.value = true;
    await vi.waitFor(() => expect(prepareFieldFiles).toHaveBeenCalledOnce());

    expect(JSON.parse(localStorage.getItem(COPY)!)).toMatchObject({ kept: false, sheet: sheet(1) });

    data.value = sheet(3);
    unsent.value = false;
    await vi.waitFor(() => expect(localStorage.getItem(COPY)).toBeNull());

    expect(copy.copy.value).toBeNull();
    expect(clearFieldFiles).toHaveBeenCalled();
  });

  it('lo que llega del servidor renueva la copia preparada; la que se enseña sin conexión no se reescribe', async () => {
    const first = mount();
    first.data.value = sheet(1);
    await first.copy.prepare();
    const prepared = JSON.parse(localStorage.getItem(COPY)!) as { savedAt: string };
    scope.stop();

    vi.spyOn(api.squads, 'sheet').mockRejectedValueOnce(offline).mockResolvedValueOnce(sheet(4));
    const again = mount();
    again.data.value = await again.copy.loadSheet();
    await vi.waitFor(() => expect(again.copy.offlineSince.value).not.toBeNull());
    expect(JSON.parse(localStorage.getItem(COPY)!).savedAt).toBe(prepared.savedAt);

    again.data.value = await again.copy.loadSheet();
    await vi.waitFor(() => expect(JSON.parse(localStorage.getItem(COPY)!).sheet).toEqual(sheet(4)));
    expect(again.copy.offlineSince.value).toBeNull();
    // Abierta con la copia: la página sigue en el acta interna aunque haya vuelto la cobertura.
    expect(again.copy.openedWithCopy.value).toBe(true);
  });

  it('«Quitar del móvil» la borra, salvo mientras quede algo sin enviar; al salir de la cuenta se olvidan todas', async () => {
    const { data, unsent, copy } = mount();
    data.value = sheet(1);
    await copy.prepare();
    unsent.value = true;

    copy.forget();
    expect(JSON.parse(localStorage.getItem(COPY)!).kept).toBe(false);

    localStorage.setItem('tt.sheet.copy.squad-1.match-2', '{}');
    forgetSheetCopies();
    expect(Object.keys(localStorage).filter((key) => key.startsWith('tt.sheet.copy.'))).toEqual([]);
  });
});
