import { describe, expect, it } from 'vitest';
import { outcomeOf, type TeamRow } from '../videoProposal';

const row = (video: TeamRow['video'], current: TeamRow['current'], field: TeamRow['field'] = 'Corners'): TeamRow => ({
  field,
  label: 'Córners',
  video,
  current,
});

describe('outcomeOf', () => {
  it('sin nada que proponer cuando el vídeo no vio el dato', () => {
    expect(outcomeOf(row([0, 0], [3, 2]))).toBe('unseen');
    expect(outcomeOf(row([null, 40], [null, null], 'Possession'))).toBe('unseen');
  });

  it('ya coincide cuando el acta tiene lo mismo que el vídeo', () => {
    expect(outcomeOf(row([4, 2], [4, 2]))).toBe('same');
  });

  it('cambia lo apuntado cuando el acta tiene otro valor', () => {
    expect(outcomeOf(row([5, 2], [4, 2]))).toBe('overwrites');
  });

  it('rellena lo que falta cuando el acta no tiene el dato', () => {
    expect(outcomeOf(row([5, 2], [null, null]))).toBe('fills');
  });
});
