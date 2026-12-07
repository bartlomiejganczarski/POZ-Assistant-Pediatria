import { DocumentationPreview } from '../../components/DocumentationPreview'
import { Panel, Placeholder } from '../../components/ui'

export function Balances() {
  return (
    <div className="visit-layout">
      <aside className="visit-rail">
        <Panel title="Sekcje wizyty"><p>Formularz bilansu jest w przygotowaniu.</p></Panel>
      </aside>
      <div className="visit-form"><Placeholder /></div>
      <aside className="visit-rail"><DocumentationPreview /></aside>
    </div>
  )
}
