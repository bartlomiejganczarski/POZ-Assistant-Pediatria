import { describe, expect, it } from 'vitest'
import { acuity, bmi, lipidPanel, number, pressureAverage } from '../src/modules/screening/calculations'
import { confirmError, examReport } from '../src/modules/screening/report'
import { emptyExam, type Exam } from '../src/modules/screening/session'
import { tests } from '../src/modules/screening/catalog'

describe('testy przesiewowe — obliczenia i potwierdzanie', () => {
  it('obsługuje przecinek, dziedzinę liczb i przypadek BMI ze specyfikacji', () => {
    expect(number('110,5')).toBe(110.5)
    expect(number('')).toBeUndefined()
    expect(number('NaN')).toBeUndefined()
    expect(number('0')).toBeUndefined()
    expect(number('0', true)).toBe(0)
    expect(bmi(20, 110)).toBeCloseTo(16.5289256, 7)
  })

  it('liczy średnią CT wyłącznie z wybranych spójnych pomiarów', () => {
    const row = (sbp: string, dbp: string, limb = 'Prawe ramię', method = 'Osłuchowa') =>
      ({ included: true, values: { sbp, dbp, limb, method } })
    const a = row('128','78'), b = row('130','76')
    expect(pressureAverage([a, b, {...row('90','50'), included:false}])).toMatchObject({sbp:129,dbp:77,count:2})
    expect(pressureAverage([a, row('130','76','Lewe ramię')]).error).toBeTruthy()
    expect(pressureAverage([a, row('130','76','Prawe ramię','Oscylometryczna')]).error).toBeTruthy()
    expect(pressureAverage([a, row('130','')]).error).toBeTruthy()
  })

  it('przelicza 5/10 na 0,5 i pomija NLP oraz zero', () => {
    expect(acuity('5/10')?.logmar).toBeCloseTo(0.30103)
    expect(acuity('0,5')?.decimal).toBe(0.5)
    expect(acuity('NLP')).toBeUndefined()
    expect(acuity('5/0')).toBeUndefined()
  })

  it('liczy nie-HDL, wykrywa niespójność i wymaga jednostki', () => {
    expect(lipidPanel({tc:'230',hdl:'50',unit:'mg/dl'}).nonHdl).toBe(180)
    expect(lipidPanel({tc:'50',hdl:'60',unit:'mg/dl'}).error).toBeTruthy()
    expect(lipidPanel({tc:'230',hdl:'50'}).nonHdl).toBeUndefined()
  })

  it('pomija puste pomiary i nie generuje drugiej strony ani zaleceń', () => {
    const exam: Exam = {...emptyExam, values:{acuityR:'5/10'}, outcome:'Niekompletny'}
    const report = examReport('TP11', exam, {})
    expect(report).toContain('Ostrość wzroku — P: 5/10')
    expect(report).not.toContain('Ostrość wzroku — L:')
    expect(report).not.toContain('Postępowanie')
    expect(confirmError('TP11', {...exam, outcome:'Ujemny', completeness:'Kompletny', reliability:'Wiarygodny'}, {})).toContain('obu stron')
  })

  it('wymaga oceny i jawnego źródła ręcznego centyla', () => {
    expect(confirmError('TP01', emptyExam, {})).toContain('Wybierz stan')
    const exam: Exam = {...emptyExam, outcome:'Wymaga oceny lekarza', values:{centile0:'30'}}
    expect(confirmError('TP01', exam, {})).toContain('źródło')
    expect(confirmError('TP01', {...exam, values:{...exam.values,reference:'Źródło testowe, wersja testowa'}}, {})).toBe('')
    expect(confirmError('TP01', {...exam, values:{...exam.values,centile0:'100,1'}}, {})).toContain('Sprawdź pole')
  })

  it('zachowuje wszystkie identyfikatory i jedną pozycję planowaną', () => {
    expect(new Set(tests.map(({id}) => id)).size).toBe(23)
    expect(tests.filter(({planned}) => planned).map(({id}) => id)).toEqual(['TP16a'])
  })
})
