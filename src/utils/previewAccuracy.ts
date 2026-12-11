// Aciertos de la previa: cuentas y textos comunes a la tarjeta de los paneles y a la pestaña de la liga. Sin ECharts.
import type { PreviewCheckDto, PreviewConfidenceDto, PreviewPick, PreviewTallyDto } from '@/types/api';
import type { Outcome } from '@/utils/format';

/** Lo que acertaría quien eligiera al azar entre victoria local, empate y victoria visitante. */
export const RANDOM_RATE = 1 / 3;

const rate = (part: number, total: number) => (total > 0 ? part / total : 0);

export const hitRate = (tally: PreviewTallyDto) => rate(tally.hits, tally.matches);
export const missRate = (tally: PreviewTallyDto) => rate(tally.misses, tally.matches);
export const exactRate = (tally: PreviewTallyDto) => rate(tally.exactScores, tally.matches);
/** Lo que se acertaría dando siempre por ganador al local. */
export const homeRate = (tally: PreviewTallyDto) => rate(tally.homeWins, tally.matches);

/** De 0 a 1 como «52 %» (con un decimal por debajo del 10 %, para que un 4,5 % no salga como un 5 %). */
export const percent = (value: number) =>
  `${(value * 100).toLocaleString('es-ES', { maximumFractionDigits: value > 0 && value < 0.1 ? 1 : 0 })} %`;

export const count = (value: number) => value.toLocaleString('es-ES');

/** «1 partido», «3 partidos», «1.154 partidos». */
export const matchCount = (value: number) => `${count(value)} ${value === 1 ? 'partido' : 'partidos'}`;

export const pickLabels: Record<PreviewPick, string> = {
  Home: 'Gana el local',
  Draw: 'Empate',
  Away: 'Gana el visitante',
};

export const pickShort: Record<PreviewPick, string> = { Home: '1', Draw: 'X', Away: '2' };

type TeamOutcome = Exclude<Outcome, null>;

/** Lo que daba la previa visto por un equipo del partido: su victoria, el empate o su derrota. */
export function teamPick(match: PreviewCheckDto, teamId: string): TeamOutcome {
  if (match.pick === 'Draw') return 'draw';
  return (match.pick === 'Home') === (match.homeTeam.id === teamId) ? 'win' : 'loss';
}

/** Cómo acabó para ese equipo. */
export function teamResult(match: PreviewCheckDto, teamId: string): TeamOutcome {
  const home = match.homeTeam.id === teamId;
  const goalsFor = home ? match.homeGoals : match.awayGoals;
  const goalsAgainst = home ? match.awayGoals : match.homeGoals;
  return goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss';
}

/** «Menos del 40 %», «50–60 %», «70 % o más». */
export const confidenceLabel = (band: Pick<PreviewConfidenceDto, 'fromPercent' | 'toPercent'>) =>
  band.toPercent === null
    ? `${band.fromPercent} % o más`
    : band.fromPercent === 0
      ? `Menos del ${band.toPercent} %`
      : `${band.fromPercent}–${band.toPercent} %`;

/** Los tramos en corto, para el gráfico en estrecho: «< 40», «40–50», «≥ 70». */
export const confidenceShort = (band: Pick<PreviewConfidenceDto, 'fromPercent' | 'toPercent'>) =>
  band.toPercent === null
    ? `≥ ${band.fromPercent}`
    : band.fromPercent === 0
      ? `< ${band.toPercent}`
      : `${band.fromPercent}–${band.toPercent}`;
