// Los convocados que repasa CallUpReviewModal, aparte del componente para que los usen los módulos .ts.
import type { DisciplineDto } from '@/types/api';

export interface ReviewPlayer {
  id: string;
  name: string;
  shirtNumber: number | null;
  photoUrl: string | null;
  linked: boolean;
  /** Lesionado el día del partido: no puede ir. */
  injured?: boolean;
  /** Sancionado para este partido: no puede ir. */
  suspended?: boolean;
  /** Apercibido (cuatro amarillas del ciclo): puede ir, con la misma marca que en la plantilla; null si no lo está. */
  discipline?: DisciplineDto | null;
}

export interface ReviewGroup {
  key: string;
  label: string;
  short: string;
  players: ReviewPlayer[];
  /** Cuántos hay de esa posición en la plantilla. */
  total: number;
}
