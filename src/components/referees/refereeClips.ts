import type { ChoiceOption } from '@/components/ui/choice';
import type { RefereeCallKind, RefereeCallVerdict, RefereeClipDto, RefereeClipRequest } from '@/types/api';

// Lo que comparten las jugadas que un equipo adjunta a su nota a un árbitro: nombres, límites y el borrador antes de guardar.

/** Los mismos límites que comprueba la API al guardar la nota (que vuelve a mirarlos y da el aviso si no se cumplen). */
export const refereeClipLimits = {
  /** Jugadas por nota. */
  perRating: 5,
  /** Lo que dura cada una, en segundos (las mismas que una jugada destacada). */
  minSeconds: 3,
  maxSeconds: 60,
  noteLength: 280,
  maxMinute: 150,
} as const;

export const refereeVerdictLabels: Record<RefereeCallVerdict, string> = { Right: 'Acierto', Wrong: 'Error' };
export const refereeVerdictIcons: Record<RefereeCallVerdict, string> = { Right: 'circle-check', Wrong: 'circle-xmark' };

/** Primero el error: es lo que más se adjunta. */
export const refereeVerdictOptions: ChoiceOption<RefereeCallVerdict>[] = [
  { value: 'Wrong', label: refereeVerdictLabels.Wrong, icon: refereeVerdictIcons.Wrong },
  { value: 'Right', label: refereeVerdictLabels.Right, icon: refereeVerdictIcons.Right },
];

export const refereeCallLabels: Record<RefereeCallKind, string> = {
  Foul: 'Falta',
  Penalty: 'Penalti',
  Offside: 'Fuera de juego',
  Card: 'Tarjeta',
  Handball: 'Mano',
  Goal: 'Gol',
  Other: 'Otra decisión',
};

export const refereeCallOptions = (Object.keys(refereeCallLabels) as RefereeCallKind[]).map((value) => ({ value, label: refereeCallLabels[value] }));

/** «Error · Penalti · min. 34». */
export function refereeClipCaption(clip: Pick<RefereeClipDto, 'verdict' | 'call' | 'minute'>): string {
  const parts = [refereeVerdictLabels[clip.verdict], refereeCallLabels[clip.call]];
  if (clip.minute != null) parts.push(`min. ${clip.minute}`);
  return parts.join(' · ');
}

/** Mientras se recorta, el acta del partido pregunta cada poco hasta que esté lista. */
export const isRefereeClipPreparing = (clip: Pick<RefereeClipDto, 'status' | 'hidden'>) =>
  !clip.hidden && (clip.status === 'Pending' || clip.status === 'Rendering');

/** Una jugada preparada para adjuntar, aún sin guardar: lo que se manda y lo que se enseña en la lista. */
export interface RefereeClipDraft {
  key: string;
  request: RefereeClipRequest;
  /** El vídeo del que sale («Local vs Visitante dd-mm-aaaa», con la parte si va en dos). */
  videoTitle: string;
}

let draftSequence = 0;
export const refereeClipDraft = (request: RefereeClipRequest, videoTitle: string): RefereeClipDraft => ({
  key: `clip-${++draftSequence}`,
  request,
  videoTitle,
});
