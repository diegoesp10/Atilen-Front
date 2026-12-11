import { describe, expect, it } from 'vitest';
import { COMPACT_LEGEND, fitRadar, fittedRadarHeight, isCompact, LEGEND, legendHeight, legendRows, resolveChartSource, textWidth, wrapWords } from '@/charts/layout';

// En las pruebas no hay lienzo: textWidth estima (0,62 del tamaño de letra por carácter), así que las cuentas son exactas.
const width = (text: string, size = 12) => text.length * size * 0.62;

describe('medidas de los gráficos', () => {
  it('estima el ancho del texto sin lienzo', () => {
    expect(textWidth('Goles', 10)).toBeCloseTo(width('Goles', 10));
  });

  it('es compacto solo con la caja medida y estrecha', () => {
    expect(isCompact({ width: 0, height: 300 })).toBe(false);
    expect(isCompact({ width: 360, height: 300 })).toBe(true);
    expect(isCompact({ width: 480, height: 300 })).toBe(false);
  });

  it('resuelve una opción fija o calculada con el tamaño', () => {
    expect(resolveChartSource(300, { width: 400, height: 0 })).toBe(300);
    expect(resolveChartSource((size) => size.width / 2, { width: 400, height: 0 })).toBe(200);
  });

  it('parte los nombres entre palabras y nunca una palabra', () => {
    expect(wrapWords('Asistencias de gol', 80, 10)).toBe('Asistencias\nde gol');
    expect(wrapWords('Intercepciones', 20, 10)).toBe('Intercepciones');
  });

  describe('leyenda', () => {
    const names = ['A favor', 'En contra', 'Puntos acumulados'];
    const itemsWidth = names.reduce((sum, n) => sum + LEGEND.itemWidth + 5 + width(n) + LEGEND.itemGap, 0);

    it('cabe en una línea con sitio', () => {
      expect(legendRows(names, itemsWidth + 20)).toBe(1);
      expect(legendHeight(names, itemsWidth + 20)).toBe(10 + 16);
    });

    it('pasa de línea como ECharts cuando no cabe', () => {
      expect(legendRows(names, 200)).toBe(2);
      expect(legendHeight(names, 200)).toBe(10 + 2 * 16 + LEGEND.itemGap);
      expect(legendRows(names, 60)).toBe(3);
    });

    it('sin nombres no ocupa nada y sin medir, una línea', () => {
      expect(legendHeight([], 300)).toBe(0);
      expect(legendRows(names, 0, COMPACT_LEGEND)).toBe(1);
    });
  });

  describe('radar', () => {
    const labels = ['Goles', 'Asistencias de gol', 'Tiros a puerta', 'Entradas', 'Intercepciones', 'Nota media', 'Participación'];

    it('deja sitio a los nombres de los ejes y a la leyenda de abajo', () => {
      const fit = fitRadar(labels, { width: 320, height: 380 }, 40, 10);
      expect(fit.names[1]).toBe('Asistencias\nde gol');
      expect(fit.center).toEqual([160, 170]);
      // Cada nombre, al final de su eje (empezando arriba), cabe entre el radar y el borde.
      fit.names.forEach((name, i) => {
        const angle = Math.PI / 2 - (i * 2 * Math.PI) / fit.names.length;
        const cos = Math.abs(Math.cos(angle));
        const longest = Math.max(...name.split('\n').map((line) => width(line, 10)));
        const reach = cos < 1e-6 ? longest / 2 : (fit.radius + 8) * cos + longest;
        expect(reach).toBeLessThanOrEqual(160);
      });
      expect(fit.radius).toBeGreaterThan(60);
    });

    it('cuando manda el ancho, el alto es el justo y el radar no cambia', () => {
      const size = { width: 320, height: 380 };
      const height = fittedRadarHeight(labels, size, 40, 10);
      expect(height).toBeLessThan(380);
      expect(height).toBeGreaterThan(2 * fitRadar(labels, size, 40, 10).radius + 40);
      expect(fitRadar(labels, { width: 320, height }, 40, 10).radius).toBe(fitRadar(labels, size, 40, 10).radius);
    });

    it('con sitio de ancho, no pasa del alto de siempre', () => {
      expect(fittedRadarHeight(labels, { width: 1200, height: 380 }, 40, 10)).toBe(380);
    });

    it('no baja del radio mínimo aunque no quepa nada', () => {
      expect(fitRadar(labels, { width: 120, height: 120 }, 60, 10).radius).toBe(48);
    });
  });
});
