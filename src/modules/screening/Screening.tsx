import { useEffect, useRef, useState } from 'react'
import { Button, Panel } from '../../components/ui'
import { copyDocumentation } from '../../core/documentation'
import { useVisit } from '../../core/visit'
import { bmi, number } from './calculations'
import { choice, field, numeric, panels, pressureFields, tests, whisperFields, type Field } from './catalog'
import { developmentalExamples, developmentFields, supplements } from './materials'
import { clinicalNotice } from './references'
import { calculations, confirmError, examReport, format } from './report'
import { emptyExam, updateContext, updateExam, updateScreening, useScreening, type Exam, type Outcome, type Values } from './session'
import './screening.css'

type Definition = typeof tests[number]

const contextFields = [
  numeric('ageDays','Wiek chronologiczny','dni',true),
  choice('sex','Płeć do norm','Żeńska','Męska','Nie określono'),
  numeric('gestationWeeks','Wiek ciążowy','tyg.',true),
  numeric('gestationDays','Dodatkowe dni wieku ciążowego','dni',true),
  field('correctedAge','Wiek skorygowany, jeśli ustalono (dni)'),
  numeric('weight','Masa ciała','kg'), numeric('height','Długość / wysokość','cm'),
  field('history','Istotny wywiad okołoporodowy i rodzinny'),
]
const outcomes: Outcome[] = ['', 'Nie wykonano', 'Niekompletny', 'Niewiarygodny', 'Ujemny', 'Dodatni', 'Wymaga oceny lekarza', 'Nie dotyczy']
const categories = Array.from(new Set(tests.map(({ category }) => category)))

function Fields({ fields, values, onChange }: { fields: Field[]; values: Values; onChange: (key: string, value: string) => void }) {
  function control({ key, label, options, kind, unit, allowZero }: Field) {
    const value = values[key] ?? ''
    const invalid = kind === 'number' && value.trim() !== '' && number(value, allowZero) === undefined
    return (
      <label key={key}>
        {label}{unit && ` (${unit})`}
        {options ? <select aria-label={label} value={value} onChange={(event) => onChange(key, event.target.value)}>
          <option value="">Wybierz</option>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select> : <input value={value} type={kind === 'date' ? 'date' : 'text'}
          inputMode={kind === 'number' ? 'decimal' : undefined}
          aria-invalid={invalid || undefined} onChange={(event) => onChange(key, event.target.value)} />}
        {invalid && <span className="screen-error">Podaj liczbę {allowZero ? 'nieujemną' : 'dodatnią'}.</span>}
      </label>
    )
  }
  return (
    <div className="screen-fields">
      {fields.map((item, index) => {
        const { key } = item
        const base = key.slice(0, -1)
        if (key.endsWith('L') && fields[index - 1]?.key === base + 'R') return null
        if (key.endsWith('R') && fields[index + 1]?.key === base + 'L') {
          return <div key={base} className="screen-bilateral">{control(item)}{control(fields[index + 1])}</div>
        }
        return control(item)
      })}
    </div>
  )
}

function Materials({ definition }: { definition: Definition }) {
  const [age, setAge] = useState('')
  const development = ['TP03','TP08'].includes(definition.id)
  return (
    <details className="screen-materials">
      <summary>Instrukcja i ściągawka</summary>
      <p><strong>Wyposażenie:</strong> {definition.equipment}</p>
      <p>{definition.method}</p>
      {supplements[definition.id] && <p>{supplements[definition.id]}</p>}
      {development && <>
        <label>Wiek przykładu rozwojowego
          <select value={age} onChange={(event) => setAge(event.target.value)}>
            <option value="">Wszystkie grupy</option>
            {developmentalExamples.map(([label]) => <option key={label}>{label}</option>)}
          </select>
        </label>
        <div className="screen-table">
          <table>
            <caption>Przykłady poglądowe AAP/CDC z wersji roboczej. Pełne bazy AAP/CDC i kanadyjska wymagają uzupełnienia i weryfikacji.</caption>
            <thead><tr>{['Wiek','Motoryka','Poznawcze','Komunikacja','Społeczne'].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{developmentalExamples.filter(([label]) => !age || age === label).map(([label, ...cells]) =>
              <tr key={label}><th scope="row">{label}</th>{cells.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </>}
      {['TP09','TP09a','TP10','TP11','TP11b'].includes(definition.id) && <figure className="screen-sides">
        <div role="img" aria-label="Schemat oznaczeń stron pacjenta: OP to oko prawe, OL to oko lewe">
          <span>OP</span><span>OL</span>
        </div>
        <figcaption>Schemat poglądowy – nie do pomiaru.</figcaption>
      </figure>}
      <p className="screen-muted">Źródła do weryfikacji: {definition.source} · specyfikacja TP v0.1 · robocze.</p>
    </details>
  )
}

function CopyBox({ label, text, onEdit, button }: { label: string; text: string; onEdit?: (text: string) => void; button: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await copyDocumentation(text)
      setStatus('Skopiowano.')
    } catch {
      setStatus('Schowek niedostępny. Zaznacz i skopiuj tekst ręcznie.')
    }
  }
  return (
    <div className="screen-copy">
      <label>{label}<textarea rows={5} value={text} readOnly={!onEdit}
        onChange={(event) => { setStatus(''); onEdit?.(event.target.value) }} /></label>
      <Button disabled={!text.trim()} onClick={() => void copy()}>{button}</Button>
      <span role="status">{status}</span>
    </div>
  )
}

function AttemptEditor({ id, exam, onChange }: { id: string; exam: Exam; onChange: (patch: Partial<Exam>) => void }) {
  const pressure = id === 'TP02'
  const fields = pressure ? pressureFields : whisperFields
  const change = (index: number, patch: Partial<Exam['attempts'][number]>) =>
    onChange({ attempts: exam.attempts.map((attempt,i) => i === index ? {...attempt, ...patch} : attempt) })
  return (
    <div className="screen-stack">
      {!pressure && <p>Zestawy słów do uzupełnienia po weryfikacji praw. Możesz zarejestrować odpowiedzi z własnego zestawu.</p>}
      {exam.attempts.map((attempt, index) => (
        <fieldset key={index}>
          <legend>{pressure ? 'Pomiar' : 'Próba'} {index + 1}</legend>
          <Fields fields={fields} values={attempt.values} onChange={(key,value) => change(index, {values: {...attempt.values,[key]:value}})} />
          {pressure ? <label className="screen-check">
            <input type="checkbox" checked={Boolean(attempt.included)} onChange={(event) => change(index, {included:event.target.checked})} />
            Uwzględnij w średniej
          </label> : <>
            <div className="screen-fields">
              {(attempt.answers ?? []).map((answer, answerIndex) => <label key={answerIndex}>Odpowiedź {answerIndex + 1}
                <select value={answer} onChange={(event) => change(index, {
                  answers: attempt.answers?.map((value, i) => i === answerIndex ? event.target.value : value),
                })}>
                  <option value="">Nie oceniono</option><option>Poprawna</option><option>Błędna</option>
                </select>
              </label>)}
            </div>
            <Button onClick={() => change(index, {answers: [...(attempt.answers ?? []), '']})}>Dodaj odpowiedź</Button>
            <Button disabled={!attempt.answers?.length} onClick={() => change(index, {answers: attempt.answers?.slice(0,-1)})}>Usuń ostatnią odpowiedź</Button>
          </>}
          <Button onClick={() => onChange({attempts: exam.attempts.filter((_, i) => index !== i)})}>Usuń {pressure ? 'pomiar' : 'próbę'} {index + 1}</Button>
        </fieldset>
      ))}
      <Button onClick={() => onChange({attempts: [...exam.attempts, {values:{}, ...(pressure ? {} : {answers:['']})}]})}>
        {pressure ? 'Dodaj pomiar CT' : 'Dodaj próbę / powtórzenie'}
      </Button>
    </div>
  )
}

export function ScreeningTest({ definition, context, signature }: { definition: Definition; context: Values; signature: string }) {
  const session = useScreening()
  const { id } = definition
  const stored = session.exams[id] ?? emptyExam
  const stale = Boolean(stored.signature && stored.signature !== signature)
  const exam = stale ? {
    ...stored, outcome: '' as const, completeness: '', reliability: '', clinician: '', plan: '', notes: '', advice: '',
  } : stored
  const confirmed = exam.signature === signature
  const [error, setError] = useState('')
  const data = calculations(id, exam, context)
  const report = examReport(id, exam, context)

  function patch(changes: Partial<Exam>, findings = false) {
    setError('')
    updateExam(id, (current) => ({
      ...current,
      ...((findings || (current.signature && current.signature !== signature)) ?
        { outcome: '', completeness: '', reliability: '' } : {}),
      ...(stale ? { clinician: '', plan: '', notes: '', advice: '' } : {}),
      ...changes, signature: undefined, edited: undefined, advice: '',
    }))
  }

  return (
    <Panel title={`${id} · ${definition.title}`}>
      <div className="screen-stack">
        <p>{definition.purpose}</p>
        <Materials definition={definition} />
        {['TP01','TP02'].includes(id) && <p>Brak automatycznej interpretacji centylowej.</p>}
        {id === 'TP17' && session.exams.TP01?.signature === signature &&
          calculations('TP01', session.exams.TP01, context).rows.filter((row) => row.startsWith('Tempo wzrastania')).map((row) => <p key={row}>TP01 · {row}</p>)}
        <Fields fields={definition.fields} values={exam.values} onChange={(key,value) => patch({values:{...exam.values,[key]:value}}, true)} />
        {id === 'TP03' && exam.values.standard === 'AAP/CDC' && <>
          <p>Przykłady robocze, bez automatycznej oceny rozwoju.</p>
          <Fields fields={[choice('exampleAge','Wiek ocenianych przykładów', ...developmentalExamples.map(([label]) => label)), ...developmentFields(exam.values)]}
            values={exam.values} onChange={(key,value) => patch({values:{...exam.values,[key]:value}}, true)} />
        </>}
        {['TP02','TP07'].includes(id) && <AttemptEditor id={id} exam={exam} onChange={(changes) => patch(changes, true)} />}
        {data.rows.length > 0 && <ul className="screen-calculations">{data.rows.map((row) => <li key={row}>{row}</li>)}</ul>}
        {data.warnings.map((warning) => <p key={warning} className="screen-error">{warning}</p>)}
        <p>{clinicalNotice}</p>
        <div className="screen-fields">
          <label>Kompletność<select value={exam.completeness} onChange={(e) => patch({completeness:e.target.value})}>
            <option value="">Nie oceniono</option><option>Kompletny</option><option>Niekompletny</option>
          </select></label>
          <label>Wiarygodność<select value={exam.reliability} onChange={(e) => patch({reliability:e.target.value})}>
            <option value="">Nie oceniono</option><option>Wiarygodny</option><option>Niewiarygodny</option>
          </select></label>
          <label>Wynik przesiewu<select value={exam.outcome} onChange={(e) => patch({outcome:e.target.value as Outcome})}>
            {outcomes.map((item) => <option value={item} key={item}>{item || 'Nie oceniono'}</option>)}
          </select></label>
        </div>
        <label>Ocena kliniczna lekarza<textarea value={exam.clinician} onChange={(e) => patch({clinician:e.target.value})} /></label>
        <label>Dalsze postępowanie zatwierdzone przez lekarza<textarea value={exam.plan} onChange={(e) => patch({plan:e.target.value})} /></label>
        <label>Uwagi dodatkowe<textarea value={exam.notes} onChange={(e) => patch({notes:e.target.value})} /></label>
        {id === 'TP19' && <div>
          <Button disabled={!confirmed || !exam.plan.trim()} onClick={() =>
            updateExam(id, (current) => ({...current,advice: `Zalecenia po ocenie jamy ustnej\n${exam.plan.trim()}`}))
          }>Przygotuj zalecenia z zatwierdzonego planu</Button>
          <CopyBox label="Zalecenia dla rodziców wpisane przez lekarza" text={exam.advice}
            onEdit={(advice) => updateExam(id, () => ({...exam,advice}))} button="Kopiuj zalecenia dla rodziców" />
        </div>}
        {!confirmed && <>
          <Button className="primary" onClick={() => {
            const validation = confirmError(id, exam, context)
            setError(validation)
            if (!validation) updateExam(id, (current) => ({...current, signature, edited: undefined}))
          }}>Potwierdź wynik i przygotuj EDM</Button>
          {error && <p role="alert">{error}</p>}
          <label>Podgląd roboczy dokumentacji<textarea readOnly rows={5} value={report} /></label>
        </>}
        {confirmed && <CopyBox label="Dokumentacja do EDM" text={exam.edited ?? report} button="Kopiuj do EDM"
          onEdit={(edited) => updateExam(id, (current) => ({...current,edited}))} />}
      </div>
    </Panel>
  )
}

function Summary({ report }: { report: string }) {
  const [text, setText] = useState(report)
  return <Panel title="Zbiorczy opis EDM">
    <CopyBox label="Potwierdzone badania" text={text} onEdit={report ? setText : undefined} button="Kopiuj zbiorczo do EDM" />
  </Panel>
}

export function Screening() {
  const session = useScreening()
  const visit = useVisit((state) => state.visit)
  const reset = useVisit((state) => state.resetVisit)
  const [mode, setMode] = useState('single')
  const [active, setActive] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [panel, setPanel] = useState('')
  const activeSection = useRef<HTMLDivElement>(null)
  const { context, selected, exams } = session
  const signature = JSON.stringify([context, visit.visitDate, visit.sex, visit.birthDate, visit.prematurity, visit.measurements])
  const contextBmi = bmi(number(context.weight),number(context.height))
  const categoriesForAge = panels.find(({ label }) => panel === label)?.ids
  const filtered = tests.filter(({id,title,purpose,category:group}) =>
    (!category || category === group) && (!categoriesForAge || categoriesForAge.includes(id)) &&
    `${id} ${title} ${purpose}`.toLocaleLowerCase('pl').includes(query.trim().toLocaleLowerCase('pl')))
  const definition = tests.find(({id}) => id === active && (mode === 'single' || selected.includes(id)))
  useEffect(() => {
    if (definition) activeSection.current?.focus()
  }, [definition])
  const report = tests.flatMap(({ id }) => {
    const exam = exams[id]
    return exam?.signature === signature ? [exam.edited ?? examReport(id,exam,context)] : []
  }).filter((section) => section.trim()).join('\n\n')

  return (
    <div className="screening screen-stack">
      <Panel title="Kontekst wizyty">
        <p className="screen-muted">Prototyp. Używaj fikcyjnych danych i pomijaj dane identyfikacyjne także w polach opisowych.</p>
        <Fields fields={contextFields} values={context} onChange={updateContext} />
        {contextBmi !== undefined && <p>BMI: {format(contextBmi)} kg/m²</p>}
        <Button onClick={() => {
          if (!window.confirm('Rozpocząć nowe badanie i usunąć wszystkie dane bieżącej wizyty?')) return
          reset()
          setActive('')
        }}>Nowe badanie / Nowy pacjent</Button>
      </Panel>
      <Panel title="Katalog testów">
        <div className="screen-fields">
          <label>Tryb<select value={mode} onChange={(e) => { setMode(e.target.value); setActive('') }}>
            <option value="single">Pojedynczy test</option><option value="set">Zestaw testów</option>
          </select></label>
          <label>Szukaj testu<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <label>Kategoria<select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Wszystkie</option>{categories.map((group) => <option key={group}>{group}</option>)}
          </select></label>
          <label>Wiek / etap wizyty<select value={panel} onChange={(e) => setPanel(e.target.value)}>
            <option value="">Wszystkie</option>{panels.map(({ label }) => <option key={label}>{label}</option>)}
          </select></label>
        </div>
        <p className="screen-muted">Dobór według etapu wizyty ma charakter pomocniczy. Nie jest zweryfikowanym wykazem świadczeń obowiązkowych.</p>
        {mode === 'set' && categoriesForAge && <Button onClick={() => updateScreening((current) => ({
          ...current, selected: Array.from(new Set([...current.selected, ...categoriesForAge])),
        }))}>Dodaj zestaw dla wybranego etapu</Button>}
        {mode === 'set' && <div className="screen-actions">
          {selected.map((id) => <Button key={id} aria-pressed={id === active} onClick={() => setActive(id)}>{id}</Button>)}
          {!selected.length && <p>Zaznacz testy w katalogu.</p>}
        </div>}
      </Panel>
      {definition && <div tabIndex={-1} ref={activeSection} aria-label={definition.title}>
        <ScreeningTest key={definition.id + signature} definition={definition} context={context} signature={signature} />
      </div>}
      {mode === 'set' && <Summary key={report} report={report} />}
      <div className="screen-catalog">
        {!filtered.length && <p>Brak testów spełniających filtry.</p>}
        {filtered.map((test) => {
          const ages = panels.filter(({ ids }) => ids.includes(test.id)).map(({ label }) => label)
          return (
            <article key={test.id} className="panel screen-stack">
              <h3>{test.id} · {test.title}</h3>
              <p>{test.purpose}</p>
              <p className="screen-muted">{test.category} · {test.planned ? 'Planowany' : 'Formularz prototypowy'}{exams[test.id]?.signature === signature && ` · ${exams[test.id].outcome}`}</p>
              <p className="screen-muted">Etapy wizyt: {ages.join(', ') || 'Do uzupełnienia lub według wskazań'}</p>
              <Materials definition={test} />
              {!test.planned && (mode === 'single' ?
                <Button aria-pressed={active === test.id} onClick={() => setActive(test.id)}>Rozpocznij {test.id}</Button> :
                <label className="screen-check">
                  <input type="checkbox" checked={selected.includes(test.id)} onChange={(event) => {
                    const included = event.target.checked
                    updateScreening((current) => ({
                      ...current, selected: included ? [...current.selected, test.id] : current.selected.filter((id) => id !== test.id),
                    }))
                  }} /> Dodaj {test.id} do zestawu
                </label>)}
            </article>
          )
        })}
      </div>
    </div>
  )
}
