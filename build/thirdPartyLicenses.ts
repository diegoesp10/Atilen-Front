import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Plugin } from 'vite';

// Avisos de copyright y licencias del software de terceros que va dentro de la web. El minificador quita los
// comentarios de licencia de cada archivo, así que el build los junta en un texto aparte que se sirve con la web, como
// piden sus licencias (MIT, BSD e ISC, el aviso de copyright; Apache-2.0, su texto y el NOTICE; los iconos CC BY 4.0, la
// atribución; la tipografía OFL-1.1, su aviso y su licencia). Lo enlazan las condiciones de uso
// (`thirdPartyLicensesUrl` de src/legal/entity.ts, con el mismo nombre de archivo).
//
// Solo entran licencias permisivas: si llega una dependencia con otra (GPL, AGPL, de pago...), el build falla.

export const THIRD_PARTY_LICENSES_FILE = 'licencias-de-terceros.txt';

/** Licencias que se pueden servir en una web de pago sin abrir su código ni pagar a nadie. */
export const ALLOWED_LICENSES: ReadonlySet<string> = new Set([
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC-BY-4.0',
  'CC0-1.0',
  'ISC',
  'MIT',
  'OFL-1.1',
  'Unlicense',
  'Zlib',
]);

/** Algo de terceros que no es un paquete de npm (un modelo, unos datos), con su licencia. */
export interface ExtraNotice {
  name: string;
  license: string;
  url: string;
  notice: string;
}

export interface ThirdPartyPackage {
  name: string;
  license: string;
  url: string | null;
  /** Textos de licencia y de aviso tal como los trae el paquete (o el texto oficial si no trae ninguno). */
  texts: string[];
}

export interface ThirdPartyLicensesOptions {
  /** Paquetes cuyo código acaba en la web sin pasar por el grafo de módulos (el CSS base de Tailwind, los helpers de Vite). */
  include?: readonly string[];
  extras?: readonly ExtraNotice[];
  /** Raíz del proyecto, para encontrar los paquetes de `include`. */
  root?: string;
}

const NODE_MODULES = '/node_modules/';
const LICENSE_FILE = /^(?:licen[cs]e|copying)(?:[.-][\w.-]*)?$/i;
const NOTICE_FILE = /^notice(?:\.[\w]+)?$/i;
// Junto a este archivo (Vite y Vitest dan su carpeta real aunque empaqueten la configuración).
const OFFICIAL_TEXTS = join(import.meta.dirname, 'license-texts');

/** Carpeta del paquete al que pertenece un módulo del build, o null si no viene de node_modules. */
export function packageRootOf(moduleId: string): string | null {
  const path = moduleId.split('?')[0].replaceAll('\\', '/');
  if (path.startsWith('\0')) return null;
  const at = path.lastIndexOf(NODE_MODULES);
  if (at < 0) return null;
  const rest = path.slice(at + NODE_MODULES.length).split('/');
  const segments = rest[0]?.startsWith('@') ? 2 : 1;
  if (rest.length <= segments || rest[0] === '.pnpm') return null;
  return path.slice(0, at + NODE_MODULES.length) + rest.slice(0, segments).join('/');
}

/**
 * Si una expresión SPDX se puede cumplir solo con licencias permitidas: con OR basta una de las dos; con AND, todas.
 * La de un paquete viejo con «SEE LICENSE IN…» o sin licencia no se cumple: hay que mirarla a mano.
 */
export function isAllowedLicense(expression: string, allowed: ReadonlySet<string> = ALLOWED_LICENSES): boolean {
  // «SEE LICENSE IN archivo» (npm) es una licencia propia: cuenta como una sola, no permitida salvo que haya otra con OR.
  const tokens = expression.replace(/SEE LICEN[CS]E IN\s+\S+/gi, 'LicenseRef-see-file').match(/\(|\)|[^\s()]+/g) ?? [];
  let position = 0;
  const peek = () => tokens[position];
  const next = () => tokens[position++];

  const term = (): boolean => {
    const token = next();
    if (token === '(') {
      const value = or();
      if (next() !== ')') throw new Error(`Expresión de licencia mal formada: ${expression}`);
      return value;
    }
    if (!token || /^(?:AND|OR|WITH)$/i.test(token)) throw new Error(`Expresión de licencia mal formada: ${expression}`);
    return allowed.has(token.replace(/\+$/, ''));
  };
  const and = (): boolean => {
    let value = term();
    while (peek()?.toUpperCase() === 'AND') {
      next();
      value = term() && value;
    }
    return value;
  };
  const or = (): boolean => {
    let value = and();
    while (peek()?.toUpperCase() === 'OR') {
      next();
      value = and() || value;
    }
    return value;
  };

  try {
    const value = or();
    return position === tokens.length && value;
  } catch {
    return false;
  }
}

interface PackageJson {
  name?: string;
  license?: string | { type?: string };
  licenses?: { type?: string }[];
  author?: string | { name?: string };
  homepage?: string;
  repository?: string | { url?: string };
}

const licenseOf = (pkg: PackageJson) =>
  typeof pkg.license === 'string'
    ? pkg.license
    : (pkg.license?.type ?? pkg.licenses?.map((l) => l.type).filter(Boolean).join(' OR ') ?? '');

const urlOf = (pkg: PackageJson) => {
  const repository = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const url = pkg.homepage ?? repository?.replace(/^git\+/, '').replace(/\.git$/, '');
  return url && /^https?:\/\//.test(url) ? url : null;
};

const authorOf = (pkg: PackageJson) => (typeof pkg.author === 'string' ? pkg.author : pkg.author?.name) ?? null;

const readText = (file: string) => readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();

function filesIn(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir)
    .filter((name) => pattern.test(name) && statSync(join(dir, name)).isFile())
    .sort()
    .map((name) => join(dir, name));
}

/** El texto oficial de una licencia (build/license-texts), para el paquete que no trae el suyo. */
function officialText(license: string): string | null {
  const file = join(OFFICIAL_TEXTS, `${license}.txt`);
  return existsSync(file) ? readText(file) : null;
}

/** Lee la licencia de un paquete y sus textos; falla si su licencia no está permitida o no hay texto que poner. */
export function readPackage(root: string, allowed: ReadonlySet<string> = ALLOWED_LICENSES): ThirdPartyPackage {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageJson;
  const name = pkg.name ?? basename(root);
  const license = licenseOf(pkg);
  if (!isAllowedLicense(license, allowed)) {
    throw new Error(
      `«${name}» tiene la licencia «${license || 'sin declarar'}», que no está entre las permitidas para la web ` +
        `(${[...allowed].join(', ')}). Mira si se puede usar y, si se puede, añádela a ALLOWED_LICENSES.`,
    );
  }

  const licensesDir = join(root, 'licenses');
  const texts = [
    ...filesIn(root, LICENSE_FILE),
    ...filesIn(root, NOTICE_FILE),
    ...(existsSync(licensesDir) && statSync(licensesDir).isDirectory() ? filesIn(licensesDir, /./) : []),
  ].map(readText).filter(Boolean);

  if (texts.length === 0) {
    const official = officialText(license);
    if (!official) {
      throw new Error(
        `«${name}» (${license}) no trae el texto de su licencia y no está en build/license-texts: añade ahí ${license}.txt.`,
      );
    }
    const author = authorOf(pkg);
    texts.push(`${author ? `Autor: ${author}\n` : ''}El paquete no trae el texto de su licencia: va el oficial.\n\n${official}`);
  }

  return { name, license, url: urlOf(pkg), texts };
}

/** Un paquete por nombre (las versiones que lleve la web, con sus textos sin repetir), ordenados por nombre. */
export function collectPackages(roots: Iterable<string>, allowed: ReadonlySet<string> = ALLOWED_LICENSES): ThirdPartyPackage[] {
  const byName = new Map<string, ThirdPartyPackage>();
  for (const root of new Set(roots)) {
    const found = readPackage(root, allowed);
    const known = byName.get(found.name);
    if (!known) {
      byName.set(found.name, found);
      continue;
    }
    for (const text of found.texts) if (!known.texts.includes(text)) known.texts.push(text);
    if (!known.license.split(' / ').includes(found.license)) known.license += ` / ${found.license}`;
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

const RULE = '-'.repeat(80);
// «(CC-BY-4.0 AND MIT)» se lee igual sin los paréntesis de fuera.
const shown = (license: string) => license.replace(/^\(([^()]*)\)$/, '$1');

/** El texto que se sirve: un índice y, de cada paquete, su licencia y sus avisos. Sin versiones: no las pide ninguna licencia. */
export function renderNotices(packages: readonly ThirdPartyPackage[], extras: readonly ExtraNotice[] = []): string {
  const entries = [
    ...packages.map((p) => ({ name: p.name, license: shown(p.license), url: p.url, body: p.texts.join(`\n\n${'- '.repeat(20).trim()}\n\n`) })),
    ...extras.map((e) => ({ name: e.name, license: shown(e.license), url: e.url, body: e.notice })),
  ];
  const index = entries.map((e) => `  - ${e.name} (${e.license})`).join('\n');
  const sections = entries
    .map((e) => [RULE, e.name, `Licencia: ${e.license}`, ...(e.url ? [`Web: ${e.url}`] : []), '', e.body].join('\n'))
    .join('\n\n');
  return [
    'Atilen: licencias del software de terceros',
    '',
    'La web de Atilen lleva código, iconos, una tipografía y un modelo de terceros, todos con licencias de código',
    'abierto que permiten usarlos en un servicio como este. Estas son sus licencias y sus avisos de copyright, tal como',
    'piden que se entreguen con cada copia.',
    '',
    index,
    '',
    sections,
    '',
  ].join('\n');
}

export function thirdPartyLicenses(options: ThirdPartyLicensesOptions = {}): Plugin {
  let root = options.root ?? process.cwd();
  return {
    name: 'third-party-licenses',
    apply: 'build',
    configResolved(config) {
      root = options.root ?? config.root;
    },
    generateBundle(_output, bundle) {
      const roots = new Set<string>();
      const add = (id: string) => {
        const packageRoot = packageRootOf(id);
        if (packageRoot) roots.add(packageRoot);
      };
      for (const id of this.getModuleIds()) add(id);
      for (const file of Object.values(bundle)) if (file.type === 'chunk') file.moduleIds.forEach(add);
      for (const name of options.include ?? []) roots.add(join(root, 'node_modules', name).replaceAll('\\', '/'));

      this.emitFile({
        type: 'asset',
        fileName: THIRD_PARTY_LICENSES_FILE,
        source: renderNotices(collectPackages(roots), options.extras),
      });
    },
  };
}
