// Comprueba lo básico del .editorconfig en los archivos de texto del repositorio: UTF-8 sin BOM, sangría con espacios,
// sin espacios al final de la línea y con salto de línea al final. Lo ejecuta la CI (paso «Formato») y suelto
// `pnpm lint:format`. Sin dependencias: solo Node y git (lee la lista de archivos de git ls-files).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

const EXTENSIONES = new Set(['.ts', '.tsx', '.vue', '.js', '.mjs', '.cjs', '.json', '.css', '.html', '.yml', '.yaml']);
// Generados por herramientas: no se escriben a mano.
const FUERA = new Set(['pnpm-lock.yaml', 'package-lock.json']);

const archivos = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((ruta) => ruta && EXTENSIONES.has(extname(ruta)) && !FUERA.has(ruta));

const fallos = [];
for (const ruta of archivos) {
  const bytes = readFileSync(ruta);
  if (bytes.length === 0) continue;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) fallos.push(`${ruta}: lleva BOM (debe ser UTF-8 sin BOM)`);
  const texto = bytes.toString('utf8');
  if (!texto.endsWith('\n')) fallos.push(`${ruta}: falta el salto de línea al final`);
  texto.split('\n').forEach((linea, i) => {
    const sinCr = linea.endsWith('\r') ? linea.slice(0, -1) : linea;
    if (/^\t/.test(sinCr)) fallos.push(`${ruta}:${i + 1}: sangría con tabulador (van espacios)`);
    if (/[ \t]+$/.test(sinCr)) fallos.push(`${ruta}:${i + 1}: espacios al final de la línea`);
  });
}

if (fallos.length > 0) {
  console.error(`Formato: ${fallos.length} problema(s) con el .editorconfig:\n${fallos.map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`Formato: ${archivos.length} archivos conformes con el .editorconfig.`);
