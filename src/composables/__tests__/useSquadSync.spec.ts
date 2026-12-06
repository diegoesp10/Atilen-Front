import { effectScope, ref, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/api';
import * as http from '@/api/http';
import { SQUAD_LIVE_MS, useSquadSync } from '@/composables/useSquadSync';
import { squadSummary } from '@/test/factories';
import type { SquadDetailDto } from '@/types/api';

const detailWith = (stamp: string | null): SquadDetailDto => ({
  summary: squadSummary({ id: 'squad-1' }),
  canInvitePlayers: true,
  canManage: true,
  staff: [],
  players: [],
  leftPlayers: [],
  stamp,
});

/** La página de la plantilla con lo que haría el contexto: `refresh` trae la plantilla con la huella que tenga la API. */
function page(initialStamp: string | null = 'a1') {
  let serverStamp = initialStamp ?? 'a1';
  const detail = shallowRef<SquadDetailDto | null>(detailWith(initialStamp));
  const busy = ref(false);
  const refresh = vi.fn(async () => {
    detail.value = detailWith(serverStamp);
  });
  const stamp = vi.spyOn(api.squads, 'stamp').mockImplementation(async () => ({ stamp: serverStamp }));
  const scope = effectScope();
  const sync = scope.run(() => useSquadSync({ squadId: ref('squad-1'), detail, refresh, paused: busy }))!;
  return {
    sync,
    detail,
    busy,
    refresh,
    stamp,
    scope,
    changeOnServer(next: string) {
      serverStamp = next;
    },
  };
}

let current: ReturnType<typeof page> | null = null;
const open = (initialStamp?: string | null) => (current = page(initialStamp));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  current?.scope.stop();
  current = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('la plantilla al día en todos sus sitios', () => {
  it('un cambio en las fichas vuelve a pedir la plantilla y avisa a la temporada y a los lesionados al momento', async () => {
    const forget = vi.spyOn(http, 'forgetReads');
    const p = open();

    await p.sync.changed();

    expect(forget).toHaveBeenCalledTimes(1);
    expect(p.refresh).toHaveBeenCalledTimes(1);
    expect(p.sync.revision.value).toBe(1);
    expect(p.sync.injuriesRevision.value).toBe(1);
    // Sin esperar al temporizador: aún no se ha preguntado la huella.
    expect(p.stamp).not.toHaveBeenCalled();
  });

  it('lo que cambian las lesiones avisa a la temporada, pero el panel de lesiones no se vuelve a pedir lo suyo', async () => {
    const p = open();

    await p.sync.changed('injuries');

    expect(p.sync.revision.value).toBe(1);
    expect(p.sync.injuriesRevision.value).toBe(0);
  });

  it('si lo guardado ya trae la plantilla nueva, solo avisa a cada parte, sin volver a pedirla', () => {
    const p = open();

    p.sync.notify();

    expect(p.refresh).not.toHaveBeenCalled();
    expect(p.sync.revision.value).toBe(1);
    expect(p.sync.injuriesRevision.value).toBe(1);
  });

  it('cada 15 s pregunta la huella y, mientras no cambie, no vuelve a pedir nada', async () => {
    const p = open();

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);

    expect(p.stamp).toHaveBeenCalledTimes(2);
    expect(p.stamp).toHaveBeenCalledWith('squad-1');
    expect(p.refresh).not.toHaveBeenCalled();
    expect(p.sync.revision.value).toBe(0);
  });

  it('lo que cambia otro (otra pestaña, otro técnico) sale sin recargar: se olvida lo leído y se vuelve a pedir todo', async () => {
    const forget = vi.spyOn(http, 'forgetReads');
    const p = open();

    p.changeOnServer('b2');
    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);

    expect(forget).toHaveBeenCalled();
    expect(p.refresh).toHaveBeenCalledTimes(1);
    expect(p.detail.value?.stamp).toBe('b2');
    expect(p.sync.revision.value).toBe(1);
    expect(p.sync.injuriesRevision.value).toBe(1);

    // Ya al día: la siguiente vuelta no repite.
    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    expect(p.refresh).toHaveBeenCalledTimes(1);
  });

  it('mientras se guarda algo desde aquí no pregunta: lo guardado ya pondrá la página al día', async () => {
    const p = open();
    p.busy.value = true;
    p.changeOnServer('b2');

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);

    expect(p.stamp).not.toHaveBeenCalled();
    expect(p.refresh).not.toHaveBeenCalled();
  });

  it('si la recarga no llega, lo vuelve a intentar en la siguiente vuelta', async () => {
    const p = open();
    p.refresh.mockImplementationOnce(async () => undefined);
    p.changeOnServer('b2');

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    expect(p.detail.value?.stamp).toBe('a1');

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    expect(p.refresh).toHaveBeenCalledTimes(2);
    expect(p.detail.value?.stamp).toBe('b2');
  });

  it('con la pestaña oculta no pregunta; al volver a ella, pregunta en el momento', async () => {
    const p = open();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS * 3);
    expect(p.stamp).not.toHaveBeenCalled();

    hidden.mockReturnValue(false);
    p.changeOnServer('b2');
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);

    expect(p.stamp).toHaveBeenCalledTimes(1);
    expect(p.sync.revision.value).toBe(1);
  });

  it('sin huella en el detalle, toma la primera que da la API y solo actúa cuando cambia', async () => {
    const p = open(null);

    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    expect(p.refresh).not.toHaveBeenCalled();

    p.detail.value = { ...p.detail.value!, stamp: null };
    p.refresh.mockImplementation(async () => {
      p.detail.value = { ...detailWith(null) };
    });
    p.changeOnServer('b2');
    await vi.advanceTimersByTimeAsync(SQUAD_LIVE_MS);
    expect(p.refresh).toHaveBeenCalledTimes(1);
  });
});
