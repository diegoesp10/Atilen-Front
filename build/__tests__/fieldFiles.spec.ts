import { describe, expect, it } from 'vitest';
import { type BundleFile, FIELD_FILES_FILE, fieldFilesOf } from '../fieldFiles';

const chunk = (fileName: string, options: { entry?: boolean; module?: string; imports?: string[]; later?: string[]; css?: string[] } = {}): BundleFile => ({
  type: 'chunk',
  fileName,
  isEntry: options.entry ?? false,
  facadeModuleId: options.module ?? null,
  imports: options.imports ?? [],
  dynamicImports: options.later ?? [],
  viteMetadata: { importedCss: new Set(options.css ?? []), importedAssets: new Set() },
});
const asset = (fileName: string): BundleFile => ({ type: 'asset', fileName });

const bundle = Object.fromEntries(
  [
    chunk('assets/index.js', { entry: true, imports: ['assets/vue.js'], later: ['assets/MatchSheetView.js', 'assets/AdminView.js'], css: ['assets/index.css'] }),
    chunk('assets/vue.js'),
    chunk('assets/MatchSheetView.js', { module: 'C:\\atilen\\src\\views\\squad\\MatchSheetView.vue', imports: ['assets/vue.js', 'assets/format.js'], later: ['assets/PlayerNote.js'] }),
    chunk('assets/format.js', { later: ['assets/echarts.js'] }),
    chunk('assets/PlayerNote.js', { css: ['assets/PlayerNote.css'] }),
    chunk('assets/echarts.js'),
    chunk('assets/AdminView.js', { module: '/atilen/src/views/admin/AdminView.vue', imports: ['assets/format.js'] }),
    asset('assets/archivo.woff2'),
    asset('assets/index.css'),
    asset('licencias-de-terceros.txt'),
  ].map((file) => [file.fileName, file]),
);

describe('archivos para abrir sin conexión', () => {
  it('se sirven con el nombre que pide el service worker', () => {
    expect(FIELD_FILES_FILE).toBe('field-files.json');
  });

  it('el arranque sin las demás páginas, y la página con todo lo que carga (también después), su CSS y las fuentes', () => {
    expect(fieldFilesOf(bundle, ['src/views/squad/MatchSheetView.vue'])).toEqual([
      'assets/MatchSheetView.js',
      'assets/PlayerNote.css',
      'assets/PlayerNote.js',
      'assets/archivo.woff2',
      'assets/echarts.js',
      'assets/format.js',
      'assets/index.css',
      'assets/index.js',
      'assets/vue.js',
    ]);
  });

  it('una página que no está en el build para el build, en vez de dejar el campo sin ella', () => {
    expect(() => fieldFilesOf(bundle, ['src/views/squad/OtherView.vue'])).toThrow(/OtherView\.vue/);
  });
});
