import type { RosterEntryDto } from '@/types/api';

export interface ShirtNumberWearer {
  entry: RosterEntryDto;
  /** Partidos en los que llevó este número. */
  matches: number;
  /** Su parte de los partidos en que salió este número (0-100; entre los de un mismo número suman 100). */
  share: number;
}

export interface ShirtNumberRow {
  number: number;
  /** Partidos en los que salió este número, entre todos los que lo llevaron. */
  matches: number;
  wearers: ShirtNumberWearer[];
}

/**
 * Reparte 100 entre las cantidades en proporción y en enteros que suman 100 exactos: cada una se queda con la parte
 * entera de lo suyo y los puntos que faltan van a las de mayor resto (a igual resto, a la que va antes). Así nunca sale
 * 99 % ni 101 %. Sin nada que repartir, todo a 0.
 */
export function sharesOf100(counts: readonly number[]): number[] {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total <= 0) return counts.map(() => 0);

  const shares = counts.map((c) => Math.floor((c * 100) / total));
  const pending = 100 - shares.reduce((sum, s) => sum + s, 0);
  counts
    .map((c, index) => ({ index, rest: (c * 100) % total }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
    .slice(0, pending)
    .forEach(({ index }) => shares[index]++);
  return shares;
}

/**
 * Cada número que ha llevado alguien de la plantilla, de menor a mayor, con quién lo llevó (del que más al que menos) y
 * qué parte de los partidos de ese número le toca a cada uno. El dorsal de cada partido sale de su acta oficial: nadie
 * tiene uno fijo, así que un número puede repartirse entre varios jugadores.
 */
export function shirtNumberRows(roster: readonly RosterEntryDto[]): ShirtNumberRow[] {
  const byNumber = new Map<number, { entry: RosterEntryDto; matches: number; ownPercentage: number }[]>();
  for (const entry of roster) {
    for (const used of entry.shirtNumbers) {
      if (used.matches <= 0) continue;
      const wearers = byNumber.get(used.number) ?? [];
      wearers.push({ entry, matches: used.matches, ownPercentage: used.percentage });
      byNumber.set(used.number, wearers);
    }
  }

  return [...byNumber.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, wearers]) => {
      // A igualdad de partidos, primero aquel para el que ese número es más suyo.
      const ordered = wearers.sort(
        (a, b) => b.matches - a.matches || b.ownPercentage - a.ownPercentage || a.entry.fullName.localeCompare(b.entry.fullName, 'es'),
      );
      const shares = sharesOf100(ordered.map((w) => w.matches));
      return {
        number,
        matches: ordered.reduce((sum, w) => sum + w.matches, 0),
        wearers: ordered.map((w, i) => ({ entry: w.entry, matches: w.matches, share: shares[i] })),
      };
    });
}
