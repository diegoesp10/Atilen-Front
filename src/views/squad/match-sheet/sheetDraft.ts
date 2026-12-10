import type { LocalLine } from './sheetMerge';

// Lo que este navegador guarda del acta interna mientras no llega al servidor (la política de cookies lo explica como
// «tt.sheet.*»): lo cambiado en cada línea y sobre qué versión, los añadidos a mano y si ya se pulsó «Guardar acta». Es
// de la cuenta que lo escribió: otra que entre en el mismo navegador no lo ve. Se borra al llegar al servidor o al
// deshacer los cambios.
const draftKey = (squadId: string, matchId: string) => `tt.sheet.draft.${squadId}.${matchId}`;

export interface SheetDraft {
  owner: string;
  updatedAt: string;
  /** Se pulsó «Guardar acta» y aún no ha llegado: se manda solo en cuanto haya conexión. */
  pending: boolean;
  lines: LocalLine[];
  added: string[];
}

const isLine = (value: unknown): value is LocalLine => {
  const line = value as LocalLine | null;
  return typeof line?.base === 'string' && typeof line.entry?.squadPlayerId === 'string' && typeof line.entry.played === 'boolean';
};

export function readDraft(squadId: string, matchId: string, owner: string): SheetDraft | null {
  try {
    const text = localStorage.getItem(draftKey(squadId, matchId));
    const draft = text ? (JSON.parse(text) as Partial<SheetDraft>) : null;
    if (!draft || draft.owner !== owner || !Array.isArray(draft.lines)) return null;
    return {
      owner,
      updatedAt: typeof draft.updatedAt === 'string' ? draft.updatedAt : new Date().toISOString(),
      pending: draft.pending === true,
      lines: draft.lines.filter(isLine),
      added: Array.isArray(draft.added) ? draft.added.filter((id): id is string => typeof id === 'string') : [],
    };
  } catch {
    return null;
  }
}

// En una ventana privada o con el almacenamiento bloqueado no se guarda nada: el borrador vive mientras la página esté abierta.
export function writeDraft(squadId: string, matchId: string, draft: SheetDraft | null) {
  try {
    if (draft) localStorage.setItem(draftKey(squadId, matchId), JSON.stringify(draft));
    else localStorage.removeItem(draftKey(squadId, matchId));
  } catch {
    // Sin almacenamiento: se sigue igual.
  }
}
