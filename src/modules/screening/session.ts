import { useVisit } from '../../core/visit'

export type Values = Record<string, string>
export type Outcome = '' | 'Nie wykonano' | 'Niekompletny' | 'Niewiarygodny' |
  'Ujemny' | 'Dodatni' | 'Wymaga oceny lekarza' | 'Nie dotyczy'
export interface Attempt {
  values: Values
  included?: boolean
  answers?: string[]
}
export interface Exam {
  values: Values
  attempts: Attempt[]
  outcome: Outcome
  completeness: string
  reliability: string
  clinician: string
  plan: string
  notes: string
  advice: string
  signature?: string
  edited?: string
}
export interface Session {
  context: Values
  exams: Record<string, Exam>
  selected: string[]
}

export const emptyExam: Exam = {
  values: {}, attempts: [], outcome: '', completeness: '', reliability: '',
  clinician: '', plan: '', notes: '', advice: '',
}
const emptySession: Session = { context: {}, exams: {}, selected: [] }
export const readSession = (data: unknown): Session => (data as Session | undefined) ?? emptySession
export const useScreening = () => useVisit((state) => readSession(state.visit.moduleData.screening))

export function updateScreening(update: (session: Session) => Session) {
  const { visit, setModuleData } = useVisit.getState()
  setModuleData('screening', update(readSession(visit.moduleData.screening)))
}

export function updateExam(id: string, update: (exam: Exam) => Exam) {
  updateScreening((session) => ({
    ...session, exams: { ...session.exams, [id]: update(session.exams[id] ?? emptyExam) },
  }))
}

export function updateContext(key: string, value: string) {
  updateScreening((session) => ({
    ...session,
    context: { ...session.context, [key]: value },
    exams: Object.fromEntries(Object.entries(session.exams).map(([id, exam]) => [
      id, { ...exam, signature: undefined, edited: undefined, outcome: '', completeness: '', reliability: '', clinician: '', plan: '', notes: '', advice: '' },
    ])),
  }))
}
