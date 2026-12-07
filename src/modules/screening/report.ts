import { acuity, bmi, lipidPanel, number, pressureAverage, rate, ratio } from './calculations'
import { pressureFields, tests, whisperFields, type Field } from './catalog'
import { developmentFields } from './materials'
import type { Exam, Values } from './session'

export const format = (value: number) => value.toLocaleString('pl-PL', { maximumFractionDigits: 4 })
const measured = (label: string, value: number | undefined, unit = '') =>
  value === undefined ? '' : [`${label}: ${format(value)}`, unit].filter(Boolean).join(' ')

export function calculations(id: string, exam: Exam, context: Values) {
  const values = exam.values
  const height = number(context.height)
  const weight = number(context.weight)
  const waist = number(values.waist)
  const rows: string[] = []
  const warnings: string[] = []
  if (id === 'TP01') {
    rows.push(measured('BMI', bmi(weight, height), 'kg/m²'), measured('WHtR', ratio(waist, height)),
      measured('WHR', ratio(waist, number(values.hip))),
      measured('Tempo wzrastania (zgodnie z podanym odstępem)', rate(height, number(values.previousHeight), number(values.interval)), 'cm/rok'),
      measured('Tempo zmiany masy', rate(weight, number(values.previousWeight), number(values.interval)), 'kg/rok'))
  }
  if (id === 'TP02') {
    const average = pressureAverage(exam.attempts)
    if (average.error) warnings.push(average.error)
    if (average.sbp !== undefined && average.dbp !== undefined) {
      rows.push(`Średnia CT: ${format(average.sbp)}/${format(average.dbp)} mmHg · n=${average.count} · ${average.method} · ${average.limb}`)
    }
    exam.attempts.forEach(({values}, index) => {
      const s = number(values.sbp), d = number(values.dbp)
      if (s !== undefined && d !== undefined && d >= s) warnings.push(`Pomiar ${index + 1}: SBP musi przekraczać DBP.`)
    })
  }
  if (id === 'TP07') {
    exam.attempts.forEach(({ values, answers = [] }, index) => {
      const correct = answers.filter((answer) => answer === 'Poprawna').length
      const wrong = answers.filter((answer) => answer === 'Błędna').length
      rows.push(`Próba ${index + 1}: poprawne ${correct}, błędne ${wrong}, nieocenione ${answers.length - correct - wrong} z ${answers.length}.`)
      if (!values.method || !values.side || !values.set || !number(values.distance) ||
          values.quiet !== 'Tak' || values.masked !== 'Tak' || values.hidden !== 'Tak' ||
          !answers.length || correct + wrong !== answers.length) {
        warnings.push(`Próba ${index + 1}: brak kompletu wiarygodnych warunków lub odpowiedzi.`)
      }
    })
  }
  if (id === 'TP11') {
    const right = acuity(values.acuityR), left = acuity(values.acuityL)
    for (const [result, side] of [[right, 'OP'], [left, 'OL']] as const) {
      if (result) rows.push(measured(`V ${side}`, result.decimal), measured(`logMAR ${side}`, result.logmar))
    }
    if (right && left) {
      if (values.correctionR && values.correctionR !== values.correctionL) warnings.push('Wyniki uzyskano przy różnej korekcji.')
      rows.push(measured('Różnica logMAR', Math.abs(right.logmar - left.logmar)))
    }
  }
  if (id === 'TP20') {
    const first = lipidPanel(values), second = lipidPanel(values, true)
    for (const [panel, label] of [[first, 'Badanie 1'], [second, 'Badanie 2']] as const) {
      if (panel.error) warnings.push(`${label}: ${panel.error}`)
      else rows.push(measured(`${label} — nie-HDL-C`, panel.nonHdl, panel.unit))
    }
    if (!first.error && !second.error && first.unit && first.unit === second.unit) {
      for (const [key,label] of [['tc','TC'],['ldl','LDL-C'],['hdl','HDL-C'],['tg','TG'],['nonHdl','nie-HDL-C']] as const) {
        const a = first[key], b = second[key]
        if (a !== undefined && b !== undefined) rows.push(measured(`Różnica (2 − 1) — ${label}`, b - a, first.unit))
      }
    } else if (first.unit && second.unit && first.unit !== second.unit) {
      warnings.push('Badania mają różne jednostki. Różnice nie zostały obliczone.')
    }
  }
  return { rows: rows.filter(Boolean), warnings }
}

export function printFields(fields: Field[], values: Values, defaultUnit = '') {
  return fields.flatMap(({key,label,unit,kind,allowZero}) => {
    const value = values[key]?.trim()
    if (!value) return []
    if (kind === 'number' && number(value, allowZero) === undefined) return []
    return [`${label}: ${value}${kind === 'number' && (unit || defaultUnit) ? ' ' + (unit || defaultUnit) : ''}`]
  })
}

export function examReport(id: string, exam: Exam, context: Values) {
  const definition = tests.find((test) => test.id === id)
  if (!definition) return ''
  const { rows, warnings } = calculations(id, exam, context)
  const selectedFields = id === 'TP20' ? definition.fields.filter(({ key }) =>
    !['tc','ldl','hdl','tg','previous_tc','previous_ldl','previous_hdl','previous_tg'].includes(key)) : definition.fields
  const common = id === 'TP01' ? [
    measured('Masa ciała', number(context.weight), 'kg'), measured('Długość / wysokość', number(context.height), 'cm'),
  ] : []
  const lipid = id === 'TP20' ? [
    ...printFields(definition.fields.filter(({ key }) => ['tc','ldl','hdl','tg'].includes(key)), exam.values, exam.values.unit),
    ...printFields(definition.fields.filter(({ key }) => ['previous_tc','previous_ldl','previous_hdl','previous_tg'].includes(key)), exam.values, exam.values.previousUnit),
  ] : []
  const attemptLines = exam.attempts.flatMap(({values, answers, included}, index) => {
    const inputs = printFields(id === 'TP02' ? pressureFields : whisperFields, values)
    if (!inputs.length && !answers?.some(Boolean)) return []
    return [`${id === 'TP02' ? 'Pomiar' : 'Próba'} ${index + 1}${included && !warnings.length ? ' (wybrany do średniej)' : ''}: ${inputs.join('; ')}`]
  })
  return [
    `${id} — ${definition.title}`,
    ...common,
    ...printFields(selectedFields, exam.values),
    ...(id === 'TP03' ? printFields(developmentFields(exam.values).filter(({key}) =>
      !['Nie oceniono','Nie dotyczy'].includes(exam.values[key])), exam.values) : []),
    ...lipid, ...attemptLines, ...rows,
    ...warnings.map((warning) => `Ograniczenie: ${warning}`),
    exam.outcome && `Wynik przesiewu (ocena lekarza): ${exam.outcome}`,
    exam.completeness && `Kompletność: ${exam.completeness}`,
    exam.reliability && `Wiarygodność: ${exam.reliability}`,
    exam.clinician.trim() && `Ocena kliniczna lekarza: ${exam.clinician.trim()}`,
    exam.plan.trim() && `Postępowanie zatwierdzone przez lekarza: ${exam.plan.trim()}`,
    exam.notes.trim() && `Uwagi: ${exam.notes.trim()}`,
  ].filter(Boolean).join('\n')
}

export function confirmError(id: string, exam: Exam, context: Values): string {
  const definition = tests.find((test) => test.id === id)!
  for (const fields of [
    { values: exam.values, fields: definition.fields },
    ...exam.attempts.map(({ values }) => ({ values, fields: id === 'TP02' ? pressureFields : whisperFields })),
  ]) {
    for (const { key, kind, allowZero, label } of fields.fields) {
      const value = fields.values[key]?.trim()
      if (kind !== 'number' || !value) continue
      const parsed = number(value, allowZero)
      if (parsed === undefined || (key.startsWith('centile') && parsed > 100)) return `Sprawdź pole „${label}”.`
    }
  }
  if (!exam.outcome) return 'Wybierz stan wyniku.'
  if (exam.outcome === 'Nie wykonano') return 'Niewykonane badanie nie trafia do EDM.'
  if (['TP01','TP02'].includes(id) && Object.keys(exam.values).some((key) =>
    (key.startsWith('centile') || key.startsWith('threshold')) && exam.values[key].trim()) && !exam.values.reference?.trim()) {
    return 'Podaj źródło i wersję ręcznie wprowadzonych norm.'
  }
  if (id === 'TP20' && [
    ['unit','tc','ldl','hdl','tg'],
    ['previousUnit','previous_tc','previous_ldl','previous_hdl','previous_tg'],
  ].some(([unit, ...keys]) => keys.some((key) => exam.values[key]?.trim()) && !exam.values[unit])) {
    return 'Podaj jednostkę każdego wprowadzonego lipidogramu.'
  }
  if (exam.outcome === 'Ujemny') {
    if (exam.completeness !== 'Kompletny' || exam.reliability !== 'Wiarygodny' || calculations(id, exam, context).warnings.length) {
      return 'Wynik ujemny wymaga kompletnego i wiarygodnego badania bez nierozwiązanych niespójności.'
    }
    const pairs = new Map([
      ['TP04', ['barlowR','barlowL','ortolaniR','ortolaniL']],
      ['TP06',['responseR','responseL']], ['TP09',['reflexR','reflexL']],
      ['TP09a',['reflexR','reflexL']], ['TP11',['acuityR','acuityL']],
      ['TP11b',['acuityR','acuityL']], ['TP18',['locationR','locationL']],
    ])
    if (pairs.get(id)?.some((key) => !exam.values[key]?.trim() || exam.values[key] === 'Nie oceniono')) {
      return 'Potwierdzenie wyniku ujemnego wymaga ustaleń dla obu stron.'
    }
    if (['TP09','TP10'].includes(id) && exam.values.fixation !== 'Tak') return 'Potwierdź fiksację.'
    if (id === 'TP09a' && [exam.values.reflexR, exam.values.reflexL].some((value) => value !== 'Obecny')) {
      return 'Stwierdzone odchylenie refleksu wymaga oceny lekarza.'
    }
    if (id === 'TP07' && !['Prawe','Lewe'].every((side) => exam.attempts.some(({values}) => values.side === side))) {
      return 'Uzupełnij próby dla obojga uszu.'
    }
    if (id === 'TP05' && !Object.entries(exam.values).some(([key,value]) => /^risk\d+$/.test(key) && ['Tak','Nie'].includes(value))) {
      return 'Nieustalony wywiad nie jest ujemnym wynikiem przesiewu.'
    }
    const findings = printFields(definition.fields, exam.values)
    const hasMeasurements = (id === 'TP01' && [context.weight, context.height].some((value) => number(value) !== undefined))
      || exam.attempts.some(({ values }) => Object.values(values).some((value) => value.trim()))
    if (!findings.length && !hasMeasurements) return 'Uzupełnij ustalenia badania.'
  }
  return ''
}
