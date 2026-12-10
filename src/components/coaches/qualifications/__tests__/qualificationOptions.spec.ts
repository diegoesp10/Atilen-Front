import { describe, expect, it } from 'vitest';
import { coachQualification } from '@/test/factories';
import { headlineLicense, qualificationPeriod, titleSuggestions } from '../qualificationOptions';

describe('propuestas para el título', () => {
  it('propone los del tipo que contienen lo escrito, sin mirar tildes ni mayúsculas', () => {
    expect(titleSuggestions('CoachingLicense', 'tecnico deportivo')).toEqual(['Técnico Deportivo en Fútbol', 'Técnico Deportivo Superior en Fútbol']);
    expect(titleSuggestions('OfficialStudies', 'FISIO')).toEqual(['Grado en Fisioterapia']);
  });

  it('no propone el que ya está escrito entero, ni más de los que caben', () => {
    expect(titleSuggestions('CoachingLicense', 'Licencia UEFA B')).toEqual([]);
    expect(titleSuggestions('CoachingLicense', '')).toHaveLength(5);
    expect(titleSuggestions('CoachingLicense', 'uefa', 2)).toEqual(['Licencia UEFA Pro', 'Licencia UEFA A']);
  });

  it('en «Otra titulación» no propone nada: cada uno pone la suya', () => {
    expect(titleSuggestions('Other', '')).toEqual([]);
  });
});

describe('periodo de una titulación', () => {
  it.each([
    [{ startYear: 2019, endYear: 2021, inProgress: false }, '2019 – 2021'],
    [{ startYear: 2022, endYear: 2022, inProgress: false }, '2022'],
    [{ startYear: null, endYear: 2018, inProgress: false }, '2018'],
    [{ startYear: 2015, endYear: null, inProgress: false }, '2015'],
    [{ startYear: 2024, endYear: null, inProgress: true }, 'Desde 2024 · Cursándola'],
    [{ startYear: null, endYear: null, inProgress: true }, 'Cursándola'],
    [{ startYear: null, endYear: null, inProgress: false }, ''],
  ])('%o → «%s»', (years, expected) => {
    expect(qualificationPeriod(years)).toBe(expected);
  });
});

describe('título de la cabecera del perfil', () => {
  it('es el primer título de entrenador público ya obtenido (la lista llega con el más reciente primero)', () => {
    const cursando = coachQualification({ title: 'Licencia UEFA A', inProgress: true, endYear: null });
    const privada = coachQualification({ title: 'Licencia UEFA Pro', isPublic: false });
    const grado = coachQualification({ kind: 'OfficialStudies', title: 'Grado en Fisioterapia' });
    const uefaB = coachQualification({ title: 'Licencia UEFA B' });
    const uefaC = coachQualification({ title: 'Licencia UEFA C' });

    expect(headlineLicense([cursando, privada, grado, uefaB, uefaC])).toBe(uefaB);
    expect(headlineLicense([cursando, privada, grado])).toBeNull();
  });
});
