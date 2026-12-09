import { describe, expect, it } from 'vitest';
import { MAX_TOASTS, TOAST_DURATION_MS, dismissToast, toast, toasts } from '@/composables/useToast';

describe('avisos flotantes (useToast)', () => {
  it('cada tipo con su tiempo: las confirmaciones, menos que los avisos y los errores', () => {
    toast.success('Guardado');
    toast.warning('Espera un poco');
    toast.error('No se ha podido');

    expect(toasts.map((t) => [t.kind, t.durationMs])).toEqual([
      ['success', TOAST_DURATION_MS.success],
      ['warning', TOAST_DURATION_MS.warning],
      ['error', TOAST_DURATION_MS.error],
    ]);
    expect(TOAST_DURATION_MS.success).toBeLessThan(TOAST_DURATION_MS.error);
  });

  it('con título y sin cierre automático si se pide', () => {
    toast.info('Abre el enlace', { title: 'Correo enviado', durationMs: null });

    expect(toasts).toMatchObject([{ kind: 'info', title: 'Correo enviado', message: 'Abre el enlace', durationMs: null }]);
  });

  it('el mismo aviso otra vez no se apila: sustituye al anterior (y vuelve a contar su tiempo)', () => {
    const first = toast.warning('Espera un par de minutos');
    const second = toast.warning('Espera un par de minutos');

    expect(toasts).toHaveLength(1);
    expect(toasts[0]!.id).toBe(second);
    expect(second).not.toBe(first);
  });

  it('con la misma clave, el resultado nuevo sustituye al de antes aunque sea de otro tipo', () => {
    toast.success('Correo enviado', { key: 'verificar' });
    toast.warning('Aún no puedes pedir otro', { key: 'verificar' });

    expect(toasts).toMatchObject([{ kind: 'warning', message: 'Aún no puedes pedir otro' }]);
  });

  it(`como mucho ${MAX_TOASTS} a la vez: el más antiguo deja sitio al nuevo, que va el último`, () => {
    for (let i = 1; i <= MAX_TOASTS + 2; i++) toast.info(`Aviso ${i}`);

    expect(toasts.map((t) => t.message)).toEqual(['Aviso 3', 'Aviso 4', 'Aviso 5', 'Aviso 6']);
  });

  it('se cierra por su id; uno que ya no está no hace nada', () => {
    const id = toast.success('Hecho');
    toast.info('Otro');

    dismissToast(id);
    dismissToast(id);

    expect(toasts.map((t) => t.message)).toEqual(['Otro']);
  });
});
