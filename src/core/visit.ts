import { create } from 'zustand'

export type ModuleId =
  | 'balances' | 'vaccinations' | 'anthropometry'
  | 'screening' | 'qualification' | 'recommendations'

export interface DocumentationSection {
  id: string
  title: string
  text: string
}

export interface Visit {
  visitDate: string
  birthDate?: string
  sex?: 'female' | 'male' | 'unspecified'
  prematurity?: { gestationalWeeks: number; additionalDays?: number }
  measurements: { weightKg?: number; heightCm?: number; headCircumferenceCm?: number }
  moduleData: Partial<Record<ModuleId, unknown>>
  documentation: Partial<Record<ModuleId, DocumentationSection[]>>
}

function emptyVisit(date = new Date()): Visit {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return {
    visitDate: localDate.toISOString().slice(0, 10),
    measurements: {},
    moduleData: {},
    documentation: {},
  }
}

interface VisitStore {
  visit: Visit
  updateDetails: (details: Partial<Omit<Visit, 'moduleData' | 'documentation'>>) => void
  setModuleData: (module: ModuleId, data: unknown) => void
  setDocumentation: (module: ModuleId, sections: DocumentationSection[]) => void
  resetVisit: () => void
}

export const useVisit = create<VisitStore>((set) => ({
  visit: emptyVisit(),
  updateDetails: (details) => set(({ visit }) => ({ visit: { ...visit, ...details } })),
  setModuleData: (module, data) => set(({ visit }) => ({
    visit: { ...visit, moduleData: { ...visit.moduleData, [module]: data } },
  })),
  setDocumentation: (module, sections) => set(({ visit }) => ({
    visit: { ...visit, documentation: { ...visit.documentation, [module]: sections } },
  })),
  resetVisit: () => set({ visit: emptyVisit() }),
}))
