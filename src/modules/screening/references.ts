// Port reserved for independent, versioned reference providers. No provider is registered.
export interface CentileProvider {
  evaluate(input: {
    metric: string
    value: number
    unit: string
    ageDays: number
    referenceSex: 'female' | 'male'
    heightCm?: number
    heightSds?: number
  }): { centile: number; sourceId: string; version: string } | undefined
}

interface RuleMetadata {
  id: string
  source: string
  version: string
  appliesTo: string
  status: 'draft' | 'verified' | 'clinically_approved' | 'retired'
}
export const draftRules: readonly RuleMetadata[] = [
  { id: 'tp02-mp', source: 'MP D.3', version: 'TP spec 0.1', appliesTo: 'TP02 — klasy CT i plan kontroli', status: 'draft' },
  { id: 'tp20-ptl', source: 'PTL 2025', version: 'TP spec 0.1', appliesTo: 'TP20 — ścieżka organizacyjna POZ', status: 'draft' },
  { id: 'tp20-eas', source: 'EAS 2026', version: 'TP spec 0.1', appliesTo: 'TP20 — diagnostyka FH', status: 'draft' },
]

export const clinicalNotice = 'Wymaga oceny lekarza. Automatyczne reguły kliniczne są nieaktywne.'
