import { useState } from 'react'
import { Copy } from 'lucide-react'
import { useVisit } from '../core/visit'
import { copyDocumentation, formatDocumentation } from '../core/documentation'
import { Button, Panel } from './ui'

export function DocumentationPreview() {
  const text = useVisit((state) => formatDocumentation(state.visit.documentation))
  return <DocumentationText key={text} text={text} />
}

function DocumentationText({ text }: { text: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await copyDocumentation(text)
      setStatus('Skopiowano dokumentację.')
    } catch {
      setStatus('Nie udało się skopiować. Możesz zaznaczyć tekst ręcznie.')
    }
  }

  return (
    <Panel title="Dokumentacja">
      <p className="whitespace-pre-wrap break-words">{text || 'Brak sekcji dokumentacji.'}</p>
      <Button disabled={!text} onClick={copy}><Copy size={16} /> Kopiuj tekst</Button>
      <div role="status">{status}</div>
    </Panel>
  )
}
