import type { MatchSheetDto } from '@/types/api';

// La copia del acta interna que guarda este navegador para abrirla sin conexión (la política de cookies lo explica como
// «tt.sheet.*»): la última que llegó del servidor, de quien la escribe. Se guarda con «Preparar para el campo» o mientras
// quede algo sin enviar, y se borra al quitarla del móvil, al enviarse todo (si no se preparó) o al salir de la cuenta.
const PREFIX = 'tt.sheet.copy.';
const copyKey = (squadId: string, matchId: string) => `${PREFIX}${squadId}.${matchId}`;

export interface SheetCopy {
  owner: string;
  /** Cuándo llegó del servidor lo que guarda. */
  savedAt: string;
  /** Se pidió «Preparar para el campo»: se queda aunque no haya nada por enviar. */
  kept: boolean;
  sheet: MatchSheetDto;
}

export function readSheetCopy(squadId: string, matchId: string, owner: string): SheetCopy | null {
  try {
    const text = localStorage.getItem(copyKey(squadId, matchId));
    const copy = text ? (JSON.parse(text) as Partial<SheetCopy>) : null;
    if (!copy || copy.owner !== owner || typeof copy.savedAt !== 'string' || !Array.isArray(copy.sheet?.entries)) return null;
    return { owner, savedAt: copy.savedAt, kept: copy.kept === true, sheet: copy.sheet };
  } catch {
    return null;
  }
}

/** false si no cabe o el navegador no deja guardar (ventana privada). */
export function writeSheetCopy(squadId: string, matchId: string, copy: SheetCopy | null): boolean {
  try {
    if (copy) localStorage.setItem(copyKey(squadId, matchId), JSON.stringify(copy));
    else localStorage.removeItem(copyKey(squadId, matchId));
    return true;
  } catch {
    return false;
  }
}

/** Si queda alguna copia en este navegador (de cualquier cuenta): con ninguna, los archivos de la app para el campo sobran. */
export function hasSheetCopies(): boolean {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(PREFIX));
  } catch {
    return false;
  }
}

/** Al salir de la cuenta: las copias son datos del equipo que no tienen por qué quedarse en el navegador. */
export function forgetSheetCopies() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // Sin almacenamiento no había copias.
  }
}
