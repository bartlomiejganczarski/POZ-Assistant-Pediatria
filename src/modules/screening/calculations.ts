import type { Attempt, Values } from './session'

export function number(text = '', allowZero = false): number | undefined {
  const normalized = text.trim().replace(',', '.')
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return
  const value = Number(normalized)
  if (Number.isFinite(value) && (allowZero || value > 0)) return value
}

export function ratio(numerator?: number, denominator?: number) {
  if (numerator === undefined || denominator === undefined || denominator <= 0) return
  const result = numerator / denominator
  return Number.isFinite(result) ? result : undefined
}

export function bmi(weight?: number, height?: number) {
  return ratio(weight, height === undefined ? undefined : (height / 100) ** 2)
}

export function rate(current?: number, previous?: number, years?: number) {
  return ratio(current === undefined || previous === undefined ? undefined : current - previous, years)
}

export function acuity(text = '') {
  const parts = text.trim().split('/')
  const decimal = parts.length === 2 ? ratio(number(parts[0]), number(parts[1])) : number(text)
  if (decimal === undefined || decimal <= 0) return
  return { decimal, logmar: -Math.log10(decimal) }
}

export function pressureAverage(attempts: Attempt[]) {
  const selected = attempts.filter(({ included }) => included)
  if (!selected.length) return {}
  const first = selected[0].values
  if (!first.method || !first.limb || selected.some(({ values }) =>
    values.method !== first.method || values.limb !== first.limb)) {
    return { error: 'Wybierz pomiary z tą samą określoną metodą i kończyną.' }
  }
  let sbp = 0
  let dbp = 0
  for (const { values } of selected) {
    const s = number(values.sbp)
    const d = number(values.dbp)
    if (s === undefined || d === undefined || d >= s) {
      return { error: 'Wybrane pomiary wymagają dodatniego SBP i DBP oraz SBP większego od DBP.' }
    }
    sbp += s / selected.length
    dbp += d / selected.length
  }
  if (!Number.isFinite(sbp) || !Number.isFinite(dbp)) return { error: 'Średnia poza zakresem obliczeń.' }
  return { sbp, dbp, count: selected.length, method: first.method, limb: first.limb }
}

export function lipidPanel(values: Values, second = false) {
  const prefix = second ? 'previous_' : ''
  const unit = values[second ? 'previousUnit' : 'unit']
  const tc = number(values[prefix + 'tc'], true)
  const hdl = number(values[prefix + 'hdl'], true)
  const ldl = number(values[prefix + 'ldl'], true)
  const tg = number(values[prefix + 'tg'], true)
  if (!unit || tc === undefined || hdl === undefined) return { unit, tc, hdl, ldl, tg }
  const nonHdl = tc - hdl
  if (nonHdl < 0) return { unit, tc, hdl, ldl, tg, error: 'HDL-C przekracza TC. Sprawdź wartości i jednostki.' }
  if (ldl !== undefined && ldl > nonHdl) {
    return { unit, tc, hdl, ldl, tg, nonHdl, error: 'LDL-C przekracza nie-HDL-C. Zweryfikuj wynik z laboratorium.' }
  }
  return { unit, tc, hdl, ldl, tg, nonHdl }
}
