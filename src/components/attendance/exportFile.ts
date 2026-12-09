import { fixtureName } from '@/components/attendance/ownMatch';
import type { AttendanceExportFormat, MatchAttendanceDto } from '@/types/attendance';

// El archivo de la taquilla exportada: el mismo nombre que le pone la API («Taquilla Local - Visitante dd-mm-aaaa» con uno,
// la temporada con cuántos con varios y la temporada sola con todos), con la fecha de España.

export const EXPORT_MIME: Record<AttendanceExportFormat, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv;charset=utf-8',
};

const spainDay = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' });
const safe = (name: string) => name.replace(/[\\/:*?"<>|\p{Cc}]/gu, '-');

/** `chosen` null: toda la temporada (del equipo, si hay uno). */
export function exportFileName(format: AttendanceExportFormat, seasonLabel: string | null, teamName: string | null, chosen: readonly MatchAttendanceDto[] | null) {
  if (chosen?.length === 1) {
    const m = chosen[0]!;
    return `${safe(`Taquilla ${fixtureName(m.match, m.own)} ${spainDay.format(new Date(m.match.kickoffAt)).replace(/\//g, '-')}`)}.${format}`;
  }
  const season = (seasonLabel ?? 'temporada').replace(/\//g, '-');
  const count = chosen ? ` (${chosen.length} ${chosen.length === 1 ? 'partido' : 'partidos'})` : '';
  return `${safe(`Taquilla ${teamName ?? 'del club'} ${season}${count}`)}.${format}`;
}

/** Descarga lo que llega de la API con ese nombre. */
export function saveFile(content: Blob, format: AttendanceExportFormat, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: EXPORT_MIME[format] }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
