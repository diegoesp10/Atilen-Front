import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import router from '@/router';

// public/robots.txt: que un buscador lo entiende y que no aparta ninguna página pública. Lighthouse no lo revisa (lo
// descarga con un margen fijo de 2 s que una máquina cargada no siempre cumple); que se sirve como texto, y no la página
// de la app, lo comprueba e2e/lighthouse.spec.ts.

// Vitest se ejecuta desde la raíz del frontal (vitest.config.ts).
const robots = readFileSync(join(process.cwd(), 'public', 'robots.txt'), 'utf8');

const DIRECTIVES = new Set(['user-agent', 'allow', 'disallow', 'sitemap', 'crawl-delay']);
const RULE = /^([a-z-]+)\s*:\s*(.*)$/i;

/** Las líneas con algo, sin comentarios. */
const lines = robots
  .split(/\r?\n/)
  .map((line) => line.replace(/#.*/, '').trim())
  .filter(Boolean);

const rules = lines.map((line) => {
  const match = RULE.exec(line);
  return { directive: match?.[1]?.toLowerCase() ?? '', value: match?.[2] ?? '' };
});
const disallowed = rules.filter((rule) => rule.directive === 'disallow').map((rule) => rule.value);

// Lo que encuentra un buscador sin cuenta: la portada, entrar y registrarse, los precios, la liga, los equipos, los
// partidos, los árbitros y los textos legales.
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/registro',
  '/licencias',
  '/precios',
  '/liga',
  '/equipos',
  '/equipos/1',
  '/partidos/1',
  '/arbitros',
  '/arbitros/1',
  '/privacidad',
  '/condiciones',
  '/cookies',
  '/fuentes-de-datos',
];

describe('robots.txt', () => {
  it('cada línea es una directiva que entienden los buscadores', () => {
    const unknown = lines.filter((line, index) => !RULE.test(line) || !DIRECTIVES.has(rules[index]?.directive ?? ''));
    expect(unknown).toEqual([]);
  });

  it('las reglas van tras un User-agent', () => {
    expect(rules[0]?.directive).toBe('user-agent');
  });

  it('cada ruta apartada empieza por /', () => {
    expect(disallowed.filter((path) => !path.startsWith('/'))).toEqual([]);
  });

  it.each(PUBLIC_PATHS)('deja indexar %s', (path) => {
    expect(router.resolve(path).name, 'la ruta existe').not.toBe('not-found');
    expect(disallowed.filter((prefix) => path.startsWith(prefix))).toEqual([]);
  });
});
