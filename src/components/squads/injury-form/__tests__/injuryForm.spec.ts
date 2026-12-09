import { describe, expect, it } from 'vitest';
import type { InjuryDto, InjuryOccasionDto, InjuryProposalDto, InjuryTypeDto } from '@/types/api';
import { emptyFields, formBlockedOf, kindOccasionsOf, occasionOptionsOf, playerOptionsOf, startedMinOf, startingFields, startingOccasion, typeOptionsOf, type FormCheck } from '../injuryForm';

const injury = (o: Partial<InjuryDto> = {}) => ({
  id: 'i1', squadPlayerId: 'p1', playerName: 'Pelayo', type: 'MuscleTear', typeLabel: 'Rotura', averageDays: 21, reason: null, startedOn: '2099-11-01',
  expectedReturnOn: null, returnedOn: null, active: true, daysOut: 10, site: 'hamstrings', side: 'Left', grade: null, mechanism: null, occasion: null, ...o,
}) as unknown as InjuryDto;
const type = (o: Partial<InjuryTypeDto>): InjuryTypeDto => ({ type: 'MuscleTear', label: 'Rotura', averageDays: 21, siteKind: 'Muscle', baseSite: null, sites: [], graded: true, active: true, ...o });
const match: InjuryOccasionDto = { kind: 'Match', id: 'm1', day: '2099-11-29', label: 'J12' };
const check = (o: Partial<FormCheck> = {}): FormCheck => ({
  busy: false, mode: 'new', form: { ...emptyFields('2099-12-01'), squadPlayerId: 'p1', type: 'Contusion' }, today: '2099-12-01', asksSite: false, sitesLoaded: true,
  sitesError: null, chosenSite: null, siteKind: null, asksSide: false, sideSite: null, where: 'None', selectedOccasion: null, ...o,
});

describe('formulario de la lesión: reglas sin estado', () => {
  it('se abre con la lesión al corregirla y con lo que sugiere la crónica si es del mismo tipo', () => {
    const target = injury({ occasion: match });
    expect(startingOccasion('edit', target, {})).toBe(match);
    expect(startingOccasion('new', target, {})).toBeNull();
    expect(startingFields('edit', target, {}, match, '2099-12-01')).toMatchObject({ type: 'MuscleTear', site: 'hamstrings', grade: 'Unknown', expectedReturnOn: '' });

    const proposal = { suggestedType: 'AnkleSprain', suggestedSite: 'ankle', suggestedSide: 'Right' } as InjuryProposalDto;
    const fromReport = startingFields('new', null, { type: 'AnkleSprain', startedOn: '2099-12-31', proposal }, null, '2099-12-01');
    expect(fromReport).toMatchObject({ startedOn: '2099-12-01', site: 'ankle', side: 'Right' });
    expect(startingFields('new', null, { type: 'Contusion', proposal }, match, '2099-12-01')).toMatchObject({ startedOn: '2099-11-29', site: null });
    expect(startingFields('relapse', injury(), { type: 'Contusion' }, null, '2099-12-01')).toMatchObject({ type: 'MuscleTear', site: 'hamstrings', side: 'Left' });
  });

  it('ofrece los jugadores sin lesión abierta y los tipos que no se han retirado (salvo el de la lesión)', () => {
    const players = playerOptionsOf([{ id: 'p1', fullName: 'Pelayo' }, { id: 'p2', fullName: 'Nel', unavailable: 'no convocado' }, { id: 'p3', fullName: 'Xuan' }], ['p1', 'p3'], injury());
    expect(players.map((p) => [p.value, p.disabled, p.hint])).toEqual([['p1', false, undefined], ['p2', true, 'no convocado'], ['p3', true, 'ya tiene una lesión abierta']]);

    const types = [type({}), type({ type: 'Old' as never, label: 'Retirada', active: false }), type({ type: 'Contusion', label: 'Contusión', averageDays: null })];
    expect(typeOptionsOf(types, null, true).map((o) => [o.value, o.hint])).toEqual([['MuscleTear', '≈ 21 días'], ['Contusion', 'sin referencia']]);
    expect(typeOptionsOf(types, injury({ type: 'Old' as never }), true).map((o) => o.value)).toEqual(['MuscleTear', 'Old', 'Contusion']);
    expect(typeOptionsOf(types, injury({ type: 'Gone' as never, typeLabel: 'Desaparecida' }), true).at(-1)).toMatchObject({ value: 'Gone', label: 'Desaparecida' });
  });

  it('ofrece lo que ya ha empezado, después del alta de la anterior, y el sitio con el que se abre', () => {
    const list = [match, { ...match, id: 'm2', day: '2099-12-20' }, { ...match, id: 'm0', day: '2099-10-01' }];
    expect(kindOccasionsOf(list, 'Match', '2099-12-01', '2099-11-01').map((o) => o.id)).toEqual(['m1']);
    expect(occasionOptionsOf([], { ...match, id: 'old' }, 'Match').map((o) => o.value)).toEqual(['old']);
    expect(startedMinOf('2099-11-01', '2099-11-29')).toBe('2099-11-29');
    expect(startedMinOf(undefined, undefined)).toBeUndefined();
  });

  it('dice qué falta para guardar', () => {
    expect(formBlockedOf(check())).toBeUndefined();
    expect(formBlockedOf(check({ form: { ...emptyFields('2099-12-01') } }))).toBe('Elige al jugador');
    expect(formBlockedOf(check({ asksSite: true, sitesLoaded: false }))).toBe('Cargando los sitios del cuerpo…');
    expect(formBlockedOf(check({ where: 'Training' }))).toBe('Elige el entrenamiento en que se lesionó');
    expect(formBlockedOf(check({ startMin: '2099-12-02' }))).toBe('La recaída no puede empezar antes del alta de la lesión anterior');
    expect(formBlockedOf(check({ where: 'Match', selectedOccasion: { ...match, day: '2099-12-01' }, form: { ...check().form, startedOn: '2099-11-30' } }))).toMatch(/^La fecha del parte no puede ser anterior/);
    expect(formBlockedOf(check({ form: { ...check().form, expectedReturnOn: '2099-11-01' } }))).toBe('La vuelta prevista no puede ser anterior al parte');
  });
});
