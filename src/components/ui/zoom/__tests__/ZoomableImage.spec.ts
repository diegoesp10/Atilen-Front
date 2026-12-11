import { enableAutoUnmount, mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ZoomableImage from '../ZoomableImage.vue';

enableAutoUnmount(afterEach);

const FULL = 'https://api.atilen.test/api/teams/1/crest?v=3';

/**
 * La imagen dentro de lo que la rodea en la app (`around`: un enlace, un botón, una opción...), con el visor yendo de
 * verdad a <body> para ver el foco, Escape y el scroll de la página.
 */
function setup(options: { src?: string | null; zoomable?: boolean; around?: 'a' | 'button' | 'option' | 'div' } = {}) {
  const outer = vi.fn();
  const { src = FULL, zoomable = true, around = 'div' } = options;
  const Host = defineComponent({
    setup() {
      const image = () =>
        h(ZoomableImage, { src, kind: 'crest', name: 'CD Vallobín', zoomable, class: 'h-10 w-10' }, () => h('img', { src: `${FULL}&size=128`, alt: '' }));
      return () => {
        if (around === 'a') return h('a', { href: '/equipos/1', onClick: outer }, [image(), 'CD Vallobín']);
        if (around === 'button') return h('button', { type: 'button', onClick: outer }, [image(), 'Elegir']);
        if (around === 'option') return h('ul', { role: 'listbox' }, [h('li', { role: 'option', onClick: outer }, [image()])]);
        return h('div', { onClick: outer }, [image()]);
      };
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  const trigger = () => wrapper.find('[data-zoom]');
  return { wrapper, outer, trigger };
}

const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]');

describe('foto o escudo que se ve en grande (ZoomableImage)', () => {
  it('con imagen es un botón con nombre: pulsarla abre el visor con la imagen grande y su nombre debajo', async () => {
    const { trigger } = setup();
    await nextTick();
    expect(trigger().attributes()).toMatchObject({ role: 'button', tabindex: '0', 'aria-label': 'Ver en grande el escudo de CD Vallobín', 'aria-haspopup': 'dialog' });

    await trigger().trigger('click');
    expect(dialog()?.getAttribute('aria-label')).toBe('Escudo de CD Vallobín');
    expect(dialog()?.getAttribute('aria-modal')).toBe('true');
    const image = dialog()?.querySelector('img');
    expect(image?.getAttribute('src')).toBe(FULL);
    expect(image?.getAttribute('alt')).toBe('Escudo de CD Vallobín');
    expect(dialog()?.querySelector('figcaption')?.textContent).toBe('CD Vallobín');
  });

  it('dentro de un enlace, ampliar no lo sigue ni llega a lo de alrededor; con Ctrl, el enlace se abre como siempre', async () => {
    const { trigger, outer } = setup({ around: 'a' });
    await nextTick();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    trigger().element.dispatchEvent(click);
    await nextTick();
    expect(click.defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();

    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    const withCtrl = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true });
    trigger().element.dispatchEvent(withCtrl);
    await nextTick();
    expect(withCtrl.defaultPrevented).toBe(false);
    expect(outer).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
  });

  it('con el teclado: Enter la abre sin seguir el enlace y el espacio, al soltarlo, sin bajar la página', async () => {
    const { trigger, outer } = setup({ around: 'a' });
    await nextTick();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    trigger().element.dispatchEvent(enter);
    await nextTick();
    expect(enter.defaultPrevented).toBe(true);
    expect(dialog()).not.toBeNull();
    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();

    const spaceDown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    trigger().element.dispatchEvent(spaceDown);
    await nextTick();
    expect(spaceDown.defaultPrevented).toBe(true);
    expect(dialog(), 'el espacio abre al soltarlo, como un botón').toBeNull();
    trigger().element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }));
    await nextTick();
    expect(dialog()).not.toBeNull();
    expect(outer).not.toHaveBeenCalled();
  });

  it('al abrirse el foco pasa a «Cerrar», no sale de la ventana con el tabulador y vuelve a la imagen al cerrarla', async () => {
    const { trigger } = setup();
    await nextTick();
    (trigger().element as HTMLElement).focus();
    await trigger().trigger('keydown', { key: 'Enter' });
    await nextTick();
    const close = dialog()?.querySelector('button');
    expect(close?.getAttribute('aria-label')).toBe('Cerrar');
    expect(document.activeElement).toBe(close);

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    close?.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(close);

    close?.click();
    await nextTick();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger().element);
  });

  it('Escape cierra el visor sin llegar a lo de debajo (un modal o el buscador siguen abiertos)', async () => {
    const below = vi.fn();
    window.addEventListener('keydown', below);
    try {
      const { trigger } = setup();
      await nextTick();
      await trigger().trigger('click');
      dialog()?.querySelector('button')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await nextTick();
      expect(dialog()).toBeNull();
      expect(below).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('keydown', below);
    }
  });

  it('la página no se mueve mientras está abierto; pulsar fuera lo cierra y pulsar la imagen no', async () => {
    const { trigger } = setup();
    await nextTick();
    await trigger().trigger('click');
    expect(document.body.style.overflow).toBe('hidden');

    dialog()?.querySelector('img')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(dialog()).not.toBeNull();

    dialog()?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(dialog()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('enseña que carga y, al llegar, la imagen con su proporción; si no llega, lo dice', async () => {
    const { trigger } = setup();
    await nextTick();
    await trigger().trigger('click');
    expect(dialog()?.querySelector('[role="status"]')?.textContent).toContain('Cargando la imagen');

    // La proporción se mide como la pinta el navegador (a 100 px de ancho), no con naturalHeight.
    const image = dialog()?.querySelector('img') as HTMLImageElement;
    Object.defineProperty(image, 'naturalWidth', { value: 500 });
    Object.defineProperty(image, 'naturalHeight', { value: 150 });
    image.getBoundingClientRect = () => ({ width: 100, height: 50 }) as DOMRect;
    image.dispatchEvent(new Event('load'));
    await nextTick();
    expect(dialog()?.querySelector('[role="status"]')).toBeNull();
    expect(image.style.getPropertyValue('--ratio')).toBe('2');
    expect(image.style.getPropertyValue('--max-w')).toBe('1000px');

    image.dispatchEvent(new Event('error'));
    await nextTick();
    expect(dialog()?.querySelector('[role="alert"]')?.textContent).toContain('No se ha podido abrir la imagen');
  });

  it('dentro de un botón se amplía con el ratón o el dedo, sin hacer lo del botón ni entrar en el teclado', async () => {
    const { trigger, outer } = setup({ around: 'button' });
    await nextTick();
    expect(trigger().attributes('role')).toBeUndefined();
    expect(trigger().attributes('tabindex')).toBeUndefined();
    expect(trigger().attributes('data-zoom')).toBe('pointer');

    await trigger().trigger('click');
    expect(outer).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('dentro de una opción que se elige no se amplía: pulsarla elige', async () => {
    const { trigger, outer } = setup({ around: 'option' });
    await nextTick();
    expect(trigger().attributes('data-zoom')).toBe('off');
    await trigger().trigger('click');
    expect(outer).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
  });

  it('sin imagen (las iniciales) o con zoomable en false no abre nada y lo de alrededor sigue como siempre', async () => {
    for (const options of [{ src: null }, { zoomable: false }]) {
      const { wrapper, trigger, outer } = setup(options);
      await nextTick();
      expect(trigger().attributes('role')).toBeUndefined();
      expect(trigger().attributes('tabindex')).toBeUndefined();
      await trigger().trigger('click');
      await trigger().trigger('keydown', { key: 'Enter' });
      expect(outer).toHaveBeenCalledOnce();
      expect(dialog()).toBeNull();
      wrapper.unmount();
    }
  });
});
