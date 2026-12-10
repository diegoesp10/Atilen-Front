import type { Plugin } from 'vite';

// Los archivos que necesita una página para abrirse sin conexión, sacados del grafo del build: el arranque de la app
// (lo que carga el punto de entrada sin esperar a nada) y la página con todo lo que carga, también lo que trae después
// (sus pestañas, sus ventanas). Se sirve en /field-files.json y el service worker (public/sw.js) lo guarda al preparar
// el acta para el campo. Sale del build, así que un componente nuevo de la página entra solo.

export const FIELD_FILES_FILE = 'field-files.json';

interface BundleChunk {
  type: 'chunk';
  fileName: string;
  isEntry: boolean;
  facadeModuleId: string | null;
  imports: string[];
  dynamicImports: string[];
  viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> };
}

interface BundleAsset {
  type: 'asset';
  fileName: string;
}

export type BundleFile = BundleChunk | BundleAsset;

const FONT = /\.woff2?$/;

/** Los archivos (rutas del build) de las páginas `pages` (rutas de su módulo, con «/») y del arranque de la app. */
export function fieldFilesOf(bundle: Record<string, BundleFile>, pages: string[]): string[] {
  const chunks = Object.values(bundle).filter((file): file is BundleChunk => file.type === 'chunk');
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const files = new Set<string>();
  // Lo que ya se ha recorrido y si con lo que trae después: un trozo compartido puede llegar antes desde el arranque.
  const seen = new Map<string, boolean>();

  const visit = (chunk: BundleChunk, withLater: boolean) => {
    // Lo que trae después el punto de entrada son todas las páginas de la app: nunca.
    const later = withLater && !chunk.isEntry;
    const before = seen.get(chunk.fileName);
    if (before === true || (before === false && !later)) return;
    seen.set(chunk.fileName, later);
    files.add(chunk.fileName);
    chunk.viteMetadata?.importedCss.forEach((css) => files.add(css));
    chunk.viteMetadata?.importedAssets.forEach((asset) => files.add(asset));
    for (const name of [...chunk.imports, ...(later ? chunk.dynamicImports : [])]) {
      const next = byName.get(name);
      if (next) visit(next, later);
    }
  };

  for (const chunk of chunks) if (chunk.isEntry) visit(chunk, false);
  for (const page of pages) {
    const chunk = chunks.find((c) => c.facadeModuleId?.replaceAll('\\', '/').endsWith(page));
    if (!chunk) throw new Error(`La página ${page} no tiene trozo propio en el build: sin ella no se abre sin conexión.`);
    visit(chunk, true);
  }
  // Las fuentes las nombra el CSS, no el código: van todas (son pocas).
  for (const file of Object.values(bundle)) if (file.type === 'asset' && FONT.test(file.fileName)) files.add(file.fileName);
  return [...files].sort();
}

export function fieldFiles(pages: string[]): Plugin {
  let base = '/';
  return {
    name: 'field-files',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_output, bundle) {
      let files: string[];
      try {
        files = fieldFilesOf(bundle, pages);
      } catch (error) {
        this.error(error instanceof Error ? error.message : String(error));
      }
      this.emitFile({ type: 'asset', fileName: FIELD_FILES_FILE, source: JSON.stringify(files.map((file) => `${base}${file}`)) });
    },
  };
}
