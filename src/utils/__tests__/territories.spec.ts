import { describe, expect, it } from 'vitest';
import { MY_CLUB_GROUP } from '@/composables/useMyClub';
import type { CompetitionDto, TerritoryDto } from '@/types/api';
import { competitionOptions, firstChoice, optionsInTerritory, territoriesOf, territoryOptions } from '@/utils/territories';

const NATIONAL: TerritoryDto = { id: 'nac', name: 'Nacional', kind: 'National' };
const ASTURIAS: TerritoryDto = { id: 'ast', name: 'Asturias', kind: 'Regional' };
const ANDALUCIA: TerritoryDto = { id: 'and', name: 'Andalucía', kind: 'Regional' };

const league = (id: string, territory: TerritoryDto, level: CompetitionDto['level'], sortOrder: number, teamsCount = 18) =>
  ({ id, name: id, territory, level, sortOrder, teamsCount }) as CompetitionDto;

const leagues = [
  league('3ª Asturias', ASTURIAS, 'Regional', 2),
  league('1ª Andalucía', ANDALUCIA, 'Regional', 1),
  league('Copa RFEF', NATIONAL, 'Cup', 1),
  league('Juvenil', ASTURIAS, 'Youth', 1),
  league('2ª RFEF', NATIONAL, 'National', 2),
  league('1ª RFEF', NATIONAL, 'National', 1, 0),
  league('Regional Preferente', ASTURIAS, 'Regional', 1),
];

describe('ámbitos de las ligas', () => {
  it('Nacional primero y después las comunidades por nombre, salgan de donde salgan', () => {
    expect(territoriesOf(leagues).map((t) => t.name)).toEqual(['Nacional', 'Andalucía', 'Asturias']);
  });

  it('las ligas que se enseñan, sin fútbol base, por ámbito, nivel y orden, cada una con su ámbito', () => {
    const options = competitionOptions(leagues);

    expect(options.map((o) => o.value)).toEqual(['1ª RFEF', '2ª RFEF', 'Copa RFEF', '1ª Andalucía', 'Regional Preferente', '3ª Asturias']);
    expect(options[0]).toMatchObject({ group: 'Nacional', territory: NATIONAL, hint: undefined });
    expect(options[1].hint).toBe('18 equipos');
  });

  it('cada ámbito dice cuántas ligas tiene, contando solo las que se enseñan', () => {
    expect(territoryOptions(competitionOptions(leagues), ['liga', 'ligas'])).toEqual([
      { value: 'nac', label: 'Nacional', hint: '3 ligas' },
      { value: 'and', label: 'Andalucía', hint: '1 liga' },
      { value: 'ast', label: 'Asturias', hint: '2 ligas' },
    ]);
  });

  it('las ligas de un ámbito van sin su título, salvo para separar las de tu club', () => {
    const options = competitionOptions(leagues);

    expect(optionsInTerritory(options, 'ast').map((o) => [o.value, o.group])).toEqual([['Regional Preferente', undefined], ['3ª Asturias', undefined]]);

    const mineFirst = [{ ...options[5], group: MY_CLUB_GROUP }, ...options.slice(0, 5)];
    expect(optionsInTerritory(mineFirst, 'ast').map((o) => [o.value, o.group])).toEqual([['3ª Asturias', MY_CLUB_GROUP], ['Regional Preferente', 'Asturias']]);
    expect(optionsInTerritory(options, null)).toEqual([]);
  });

  it('al cambiar de ámbito se elige la primera que se puede elegir', () => {
    expect(firstChoice([{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }])).toBe('b');
    expect(firstChoice([])).toBeNull();
  });
});
