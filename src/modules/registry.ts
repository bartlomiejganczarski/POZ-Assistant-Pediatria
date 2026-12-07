import type { ComponentType } from 'react'
import {
  BookOpen, ClipboardList, Ruler, ScanLine, ShieldCheck, Syringe, type LucideIcon,
} from 'lucide-react'
import type { ModuleId } from '../core/visit'
import { Balances } from './balances/Balances'
import { Vaccinations } from './vaccinations/Vaccinations'
import { Anthropometry } from './anthropometry/Anthropometry'
import { Screening } from './screening/Screening'
import { Qualification } from './qualification/Qualification'
import { Recommendations } from './recommendations/Recommendations'

interface ModuleDefinition {
  id: ModuleId
  title: string
  icon: LucideIcon
  Page: ComponentType
}

export const modules: readonly ModuleDefinition[] = [
  { id: 'balances', title: 'Bilanse zdrowia', icon: ClipboardList, Page: Balances },
  { id: 'vaccinations', title: 'Szczepienia ochronne', icon: Syringe, Page: Vaccinations },
  { id: 'anthropometry', title: 'Antropometria', icon: Ruler, Page: Anthropometry },
  { id: 'screening', title: 'Testy przesiewowe', icon: ScanLine, Page: Screening },
  { id: 'qualification', title: 'Kwalifikacja do szczepień', icon: ShieldCheck, Page: Qualification },
  { id: 'recommendations', title: 'Biblioteka zaleceń', icon: BookOpen, Page: Recommendations },
]
