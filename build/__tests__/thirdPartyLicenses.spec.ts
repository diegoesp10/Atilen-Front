import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  collectPackages,
  isAllowedLicense,
  packageRootOf,
  readPackage,
  renderNotices,
  THIRD_PARTY_LICENSES_FILE,
} from '../thirdPartyLicenses';

let modules: string;

const writePackage = (name: string, pkg: object, files: Record<string, string> = {}) => {
  const root = join(modules, name);
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name, ...pkg }));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
};

beforeEach(() => {
  modules = join(mkdtempSync(join(tmpdir(), 'licencias-')), 'node_modules');
});

afterEach(() => {
  rmSync(join(modules, '..'), { recursive: true, force: true });
});

describe('licencias de terceros', () => {
  it('se sirven con el nombre que enlazan las condiciones de uso', () => {
    expect(THIRD_PARTY_LICENSES_FILE).toBe('licencias-de-terceros.txt');
  });

  it('cada módulo del build lleva a la carpeta de su paquete, también con pnpm y con ámbito', () => {
    expect(packageRootOf('C:/web/node_modules/.pnpm/vue@3.5.44/node_modules/vue/dist/vue.runtime.esm-bundler.js'))
      .toBe('C:/web/node_modules/.pnpm/vue@3.5.44/node_modules/vue');
    expect(packageRootOf('C:\\web\\node_modules\\@fortawesome\\free-solid-svg-icons\\index.mjs'))
      .toBe('C:/web/node_modules/@fortawesome/free-solid-svg-icons');
    expect(packageRootOf('/web/node_modules/plyr/dist/plyr.css?inline')).toBe('/web/node_modules/plyr');
  });

  it('el código propio y los módulos virtuales no son de nadie', () => {
    expect(packageRootOf('C:/web/src/main.ts')).toBeNull();
    expect(packageRootOf('\0vite/modulepreload-polyfill.js')).toBeNull();
    expect(packageRootOf('/web/node_modules/.pnpm/lock.yaml')).toBeNull();
  });

  it('solo pasan las licencias permisivas: con OR basta una, con AND hacen falta todas', () => {
    expect(isAllowedLicense('MIT')).toBe(true);
    expect(isAllowedLicense('(CC-BY-4.0 AND MIT)')).toBe(true);
    expect(isAllowedLicense('(MPL-2.0 OR Apache-2.0)')).toBe(true);
    expect(isAllowedLicense('MIT OR SEE LICENSE IN FEEL-FREE.md')).toBe(true);
    expect(isAllowedLicense('GPL-3.0-only OR MIT')).toBe(true);

    expect(isAllowedLicense('AGPL-3.0-only')).toBe(false);
    expect(isAllowedLicense('(MIT AND GPL-2.0-only)')).toBe(false);
    expect(isAllowedLicense('SEE LICENSE IN LICENSE.md')).toBe(false);
    expect(isAllowedLicense('UNLICENSED')).toBe(false);
    expect(isAllowedLicense('')).toBe(false);
    expect(isAllowedLicense('(MIT')).toBe(false);
  });

  it('un paquete con licencia no permitida para el build', () => {
    const root = writePackage('copyleft', { license: 'AGPL-3.0-only' }, { LICENSE: 'GNU AFFERO GENERAL PUBLIC LICENSE' });
    expect(() => readPackage(root)).toThrow(/«copyleft» tiene la licencia «AGPL-3.0-only»/);
  });

  it('se lleva su licencia, su NOTICE y las de lo que incluye', () => {
    const root = writePackage('graficos', { license: 'Apache-2.0', homepage: 'https://graficos.example' }, {
      'LICENSE.txt': 'Apache License\r\nVersion 2.0',
      NOTICE: 'Graficos\nCopyright The Graficos Authors',
      'licenses/LICENSE-d3': 'Copyright Mike Bostock',
      'README.md': 'no es una licencia',
    });

    const found = readPackage(root);

    expect(found).toEqual({
      name: 'graficos',
      license: 'Apache-2.0',
      url: 'https://graficos.example',
      texts: ['Apache License\nVersion 2.0', 'Graficos\nCopyright The Graficos Authors', 'Copyright Mike Bostock'],
    });
  });

  it('sin el texto de su licencia, el oficial con su autor; si tampoco hay oficial, no pasa', () => {
    const withOfficial = writePackage('modelo', { license: 'Apache-2.0', author: 'mediapipe@google.com' });
    const [text] = readPackage(withOfficial).texts;
    expect(text).toMatch(/^Autor: mediapipe@google\.com\n/);
    expect(text).toContain('TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION');

    const withoutOfficial = writePackage('suelto', { license: 'ISC' });
    expect(() => readPackage(withoutOfficial)).toThrow(/no trae el texto de su licencia/);
  });

  it('un paquete en dos versiones sale una vez, sin repetir el texto, y en orden', () => {
    const v1 = writePackage('.pnpm/b@1/node_modules/b', { name: 'b', license: 'MIT' }, { LICENSE: 'Copyright B' });
    const v2 = writePackage('.pnpm/b@2/node_modules/b', { name: 'b', license: 'MIT' }, { LICENSE: 'Copyright B' });
    const a = writePackage('a', { license: 'ISC', repository: { url: 'git+https://github.com/a/a.git' } }, { 'license.md': 'Copyright A' });

    const packages = collectPackages([v1, v2, a, a]);

    expect(packages.map((p) => [p.name, p.url, p.texts])).toEqual([
      ['a', 'https://github.com/a/a', ['Copyright A']],
      ['b', null, ['Copyright B']],
    ]);
  });

  it('el texto lleva un índice y cada aviso entero, sin versiones', () => {
    const text = renderNotices(
      [
        { name: '@fortawesome/free-solid-svg-icons', license: '(CC-BY-4.0 AND MIT)', url: 'https://fontawesome.com', texts: ['Font Awesome Free License'] },
        { name: 'vue', license: 'MIT', url: null, texts: ['Copyright (c) Evan You', 'Otro aviso'] },
      ],
      [{ name: 'Un modelo', license: 'Apache-2.0', url: 'https://modelo.example', notice: 'Copyright Google LLC' }],
    );

    expect(text).toMatch(/^Atilen: licencias del software de terceros\n/);
    expect(text).toContain('  - @fortawesome/free-solid-svg-icons (CC-BY-4.0 AND MIT)\n  - vue (MIT)\n  - Un modelo (Apache-2.0)\n');
    expect(text).toContain('@fortawesome/free-solid-svg-icons\nLicencia: CC-BY-4.0 AND MIT\nWeb: https://fontawesome.com\n\nFont Awesome Free License');
    expect(text).toContain('vue\nLicencia: MIT\n\nCopyright (c) Evan You\n\n- - - - - - - - - - - - - - - - - - - -\n\nOtro aviso');
    expect(text).toContain('Un modelo\nLicencia: Apache-2.0\nWeb: https://modelo.example\n\nCopyright Google LLC');
    expect(text).not.toMatch(/\d+\.\d+\.\d+/);
  });
});
