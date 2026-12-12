// Comprueba que nadie vuelve a hacer a mano un marcador o un aviso: los de la app son rótulos (color macizo, corte en
// diagonal, docs/diseno.md) y salen de las piezas de src/components/ui: Badge, CountTag, IconTag, FilterChip, Alert,
// NoticeTag y NoticeBar. Falla con una pastilla (esquinas redondas con relleno), con un fondo claro de estado, con un
// icono en una caja de color claro y con un icono metido en un <Badge>. Lo que se queda así se justifica abajo, archivo
// por archivo. Se ejecuta antes de cada build (npm run build) y suelto con npm run lint:tags. Sin dependencias: solo Node.
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Lo que no es un marcador aunque lo parezca, con su motivo. Una justificación que deja de usarse también hace fallar la
// comprobación, para que la lista no crezca sola.
const PERMITIDOS = {
  'src/components/videos/VideoPlayer.vue': { reglas: ['pastilla'], motivo: 'El aviso de avanzar o retroceder diez segundos, encima del vídeo.' },
  'src/components/sheet/SheetComparison.vue': { reglas: ['fondo'], motivo: 'La celda de una tabla en la que las dos actas no dicen lo mismo.' },
  'src/components/trainings/attendance/attendance.ts': { reglas: ['fondo'], motivo: 'El mapa de calor de la asistencia: cuanto mejor, más verde.' },
  'src/components/matches/matchResult.ts': { reglas: ['fondo'], motivo: 'El fondo de un partido jugado en el calendario.' },
  'src/components/admin/live/SheetsSummaryCard.vue': { reglas: ['fondo'], motivo: 'El tramo de las actas provisionales en la barra de progreso.' },
  'src/components/squads/SquadSeasonTable.vue': { reglas: ['icono'], motivo: 'En estrecho solo cabe el icono; en ancho sale la palabra.' },
  'src/views/squad/match-sheet/SheetTable.vue': { reglas: ['icono'], motivo: 'Con la tabla apretada solo cabe el icono; si no, sale la palabra.' },
  'src/components/teams/MyClubBadge.vue': { reglas: ['icono'], motivo: 'En la clasificación de un móvil solo cabe la estrella.' },
};

const CONSEJOS = {
  pastilla: 'usa <Badge>, <CountTag> o, si se pulsa, <FilterChip>',
  fondo: 'usa <Alert> o <NoticeBar> para un aviso y <Badge> para un marcador; el color va macizo (-solid)',
  caja: 'usa <IconTag>',
  icono: 'dentro de un <Badge> solo va texto; el icono, fuera o en ninguna parte',
};

const STATES = 'success|warning|danger|info|win|draw|loss|starter|own|gold';
// Sin variante delante: un fondo claro al pasar el ratón o con el foco no es un marcador.
const PILL = /(?<![\w:-])rounded-full(?![\w-])/;
const PADDING = /(?<![\w:-])p[xytrbl]?-(?:\d|\[)/;
const SOFT = new RegExp(`(?<![\\w:-])bg-(?:${STATES})(?:-soft|(?:-solid|-strong)?/\\d+)(?![\\w-])`);
const TINT = /(?<![\w:-])bg-(?:brand|accent)-\d+\/\d+(?![\w-])/;
const CENTERED = /(?<![\w:-])(?:place-items-center|justify-center)(?![\w-])/;
const BADGE = /<Badge\b(?:[^>"]|"[^"]*")*>(.*?)<\/Badge>/gs;
const EXTENSIONS = new Set(['.vue', '.ts']);

const root = fileURLToPath(new URL('..', import.meta.url));
const toKey = (file) => relative(root, file).split(sep).join('/');

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') yield* walk(full);
    } else if (EXTENSIONS.has(extname(entry.name))) yield full;
  }
}

/** Lo que incumple un texto entre comillas (una lista de clases, casi siempre). */
function brokenRules(classes) {
  const rules = [];
  if (PILL.test(classes) && PADDING.test(classes)) rules.push('pastilla');
  if (SOFT.test(classes)) rules.push('fondo');
  else if (TINT.test(classes) && CENTERED.test(classes)) rules.push('caja');
  return rules;
}

const files = [...walk(join(root, 'src'))];
const problems = [];
const used = new Set();
for (const file of files) {
  const key = toKey(file);
  const allowed = new Set(PERMITIDOS[key]?.reglas ?? []);
  const text = readFileSync(file, 'utf8');
  const report = (index, rule) => {
    if (allowed.has(rule)) used.add(`${key} ${rule}`);
    else problems.push(`  ${key}:${text.slice(0, index).split('\n').length}  ${rule}: ${CONSEJOS[rule]}`);
  };

  // Cada trozo entre comillas, de una clase fija o de una condición de :class.
  for (const chunk of text.matchAll(/[^"'`]+/g)) for (const rule of brokenRules(chunk[0])) report(chunk.index, rule);
  for (const badge of text.matchAll(BADGE)) if (badge[1].includes('<Icon')) report(badge.index, 'icono');
}

const stale = Object.entries(PERMITIDOS).flatMap(([key, { reglas }]) => reglas.filter((rule) => !used.has(`${key} ${rule}`)).map((rule) => `  ${key}  ${rule}`));

if (problems.length) {
  console.error(`Marcadores o avisos hechos a mano (${problems.length}):`);
  console.error(problems.join('\n'));
  console.error('\nEl estilo y las piezas, en docs/diseno.md. Si de verdad no es un marcador, justifícalo en PERMITIDOS (scripts/check-tags.mjs).');
}
if (stale.length) {
  console.error(`${problems.length ? '\n' : ''}Justificaciones que ya no se usan (quítalas de PERMITIDOS en scripts/check-tags.mjs):`);
  console.error(stale.join('\n'));
}
if (problems.length || stale.length) process.exit(1);
console.log(`Marcadores: todos salen de sus piezas (${files.length} archivos).`);
