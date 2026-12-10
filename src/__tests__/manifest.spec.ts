import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import router from '@/router';

// El manifiesto de la app instalable (public/manifest.webmanifest): que todo lo que nombra existe, mide lo que dice y
// lleva a una página de verdad. Los iconos de los accesos y las capturas los saca `pnpm pwa:assets`.

interface ManifestImage {
  src: string;
  sizes: string;
  type: string;
  form_factor?: 'narrow' | 'wide';
  label?: string;
}

interface Manifest {
  icons: ManifestImage[];
  shortcuts: { name: string; description: string; url: string; icons: ManifestImage[] }[];
  screenshots: ManifestImage[];
}

// Vitest se ejecuta desde la raíz del frontal (vitest.config.ts).
const publicFile = (src: string) => join(process.cwd(), 'public', src);
const manifest = JSON.parse(readFileSync(publicFile('/manifest.webmanifest'), 'utf8')) as Manifest;

/** Ancho y alto de un PNG, de su cabecera (IHDR). */
function pngSize(src: string) {
  const bytes = readFileSync(publicFile(src));
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
}

const images = [...manifest.icons, ...manifest.shortcuts.flatMap((s) => s.icons), ...manifest.screenshots];
// El favicon es un SVG («any»); el resto, PNG con su medida.
const pngs = images.filter((image) => image.type === 'image/png');

describe('manifiesto de la app instalable', () => {
  it.each(images.map((image) => image.src))('%s existe', (src) => {
    expect(existsSync(publicFile(src))).toBe(true);
  });

  it.each(pngs.map((image) => [image.src, image.sizes] as const))('%s mide %s', (src, sizes) => {
    expect(pngSize(src)).toBe(sizes);
  });

  it('los accesos directos llevan a páginas que existen, con su icono de 96 px', () => {
    expect(manifest.shortcuts.length).toBeGreaterThan(0);
    // Android enseña cuatro como mucho al mantener pulsado el icono.
    expect(manifest.shortcuts.length).toBeLessThanOrEqual(4);
    for (const shortcut of manifest.shortcuts) {
      expect(router.resolve(shortcut.url).name).not.toBe('not-found');
      expect(shortcut.description).not.toBe('');
      expect(shortcut.icons.map((i) => i.sizes)).toContain('96x96');
    }
  });

  it('hay captura para el móvil y para el ordenador, dentro de lo que acepta Chrome', () => {
    expect(manifest.screenshots.map((s) => s.form_factor).sort()).toEqual(['narrow', 'wide']);
    for (const shot of manifest.screenshots) {
      const [width, height] = shot.sizes.split('x').map(Number) as [number, number];
      // Entre 320 y 3840 px por lado, y el largo no más de 2,3 veces el corto.
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(320);
      expect(Math.max(width, height)).toBeLessThanOrEqual(3840);
      expect(Math.max(width, height) / Math.min(width, height)).toBeLessThanOrEqual(2.3);
      expect(shot.form_factor === 'narrow' ? height > width : width > height).toBe(true);
      expect(shot.label).toBeTruthy();
    }
  });
});
