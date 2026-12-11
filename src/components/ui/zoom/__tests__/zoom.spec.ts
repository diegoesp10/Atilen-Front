import { afterEach, describe, expect, it } from 'vitest';
import { MAX_UPSCALE, MIN_LONG_SIDE, fitVariables, zoomModeFor, zoomTexts } from '../zoom';

function inside(html: string): Element {
  document.body.innerHTML = html;
  const target = document.querySelector('[data-target]');
  if (!target) throw new Error('falta el elemento de la prueba');
  return target;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('dónde se amplía una imagen (zoomModeFor)', () => {
  it('suelta o dentro de un enlace, de una fila o de una etiqueta, es un botón que se pulsa también con el teclado', () => {
    expect(zoomModeFor(inside('<div><span data-target></span></div>'))).toBe('button');
    expect(zoomModeFor(inside('<a href="/equipos/1"><span data-target></span> CD Vallobín</a>'))).toBe('button');
    expect(zoomModeFor(inside('<table><tr onclick="void 0"><td><span data-target></span></td></tr></table>'))).toBe('button');
    expect(zoomModeFor(inside('<label><input type="checkbox"><span data-target></span></label>'))).toBe('button');
  });

  it('dentro de un botón se amplía con el ratón o el dedo, sin entrar en el recorrido del teclado', () => {
    expect(zoomModeFor(inside('<button type="button"><span><span data-target></span></span></button>'))).toBe('pointer');
    expect(zoomModeFor(inside('<div role="button" tabindex="0"><span data-target></span></div>'))).toBe('pointer');
  });

  it('dentro de lo que se elige (una opción, una pestaña, una casilla) no se amplía', () => {
    expect(zoomModeFor(inside('<ul role="listbox"><li role="option"><span data-target></span></li></ul>'))).toBe('off');
    expect(zoomModeFor(inside('<div role="menu"><button role="menuitemradio"><span data-target></span></button></div>'))).toBe('off');
    expect(zoomModeFor(inside('<div role="tablist"><button role="tab"><span data-target></span></button></div>'))).toBe('off');
  });

  it('el propio elemento no cuenta: es el botón que amplía, no lo que lo rodea', () => {
    expect(zoomModeFor(inside('<section><span role="button" tabindex="0" data-target></span></section>'))).toBe('button');
  });

  it('sin elemento (aún no está en la página), como un botón', () => {
    expect(zoomModeFor(null)).toBe('button');
  });
});

describe('textos del visor (zoomTexts)', () => {
  it('dicen qué se amplía y de quién es', () => {
    expect(zoomTexts('crest', 'CD Vallobín')).toEqual({ trigger: 'Ver en grande el escudo de CD Vallobín', dialog: 'Escudo de CD Vallobín' });
    expect(zoomTexts('photo', ' Ana Pérez ')).toEqual({ trigger: 'Ver en grande la foto de Ana Pérez', dialog: 'Foto de Ana Pérez' });
  });

  it('sin nombre, solo qué es', () => {
    expect(zoomTexts('photo', '')).toEqual({ trigger: 'Ver en grande la foto', dialog: 'Foto' });
  });
});

describe('medidas de la imagen en el visor (fitVariables)', () => {
  it('guarda la proporción de la imagen y la deja crecer hasta el doble de su tamaño', () => {
    expect(fitVariables(500, 500 / 530)).toEqual({ '--ratio': '0.9434', '--max-w': '1000px' });
    expect(fitVariables(1500, 1)).toEqual({ '--ratio': '1', '--max-w': `${1500 * MAX_UPSCALE}px` });
  });

  it('una imagen pequeña o un SVG que solo trae su caja llegan al menos a 512 px por el lado largo', () => {
    expect(fitVariables(64, 1)).toEqual({ '--ratio': '1', '--max-w': `${MIN_LONG_SIDE}px` });
    // Un escudo en SVG de 80 × 100 sin tamaño: el navegador le da 120 × 150.
    expect(fitVariables(120, 0.8)).toEqual({ '--ratio': '0.8', '--max-w': '410px' });
    expect(fitVariables(200, 2)).toEqual({ '--ratio': '2', '--max-w': '512px' });
  });

  it('sin proporción, cuadrada; sin ancho propio, hasta donde quepa', () => {
    expect(fitVariables(0, 0.8)).toEqual({ '--ratio': '0.8', '--max-w': '100vw' });
    expect(fitVariables(300, 0)).toEqual({ '--ratio': '1', '--max-w': '600px' });
    expect(fitVariables(300, Number.NaN)).toEqual({ '--ratio': '1', '--max-w': '600px' });
  });
});
