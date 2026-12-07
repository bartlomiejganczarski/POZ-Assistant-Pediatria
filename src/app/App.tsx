import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, House, Moon, Plus, Stethoscope, Sun } from 'lucide-react'
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router'
import { Button } from '../components/ui'
import { useVisit } from '../core/visit'
import { modules } from '../modules/registry'

export function App() {
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [status, setStatus] = useState('')
  const resetVisit = useVisit((state) => state.resetVisit)
  const navigate = useNavigate()

  function startVisit() {
    if (window.confirm('Rozpocząć nową wizytę i usunąć wszystkie dane bieżącej wizyty?')) {
      resetVisit()
      navigate('/')
      setStatus('Rozpoczęto nową wizytę.')
    }
  }

  return (
    <div className="shell" data-theme={dark ? 'dark' : 'light'}>
      <header className="header">
        <Link to="/" className="brand"><Stethoscope size={22} /> POZ Assistant Pediatria</Link>
        <div className="actions">
          <Button aria-label={dark ? 'Włącz tryb jasny' : 'Włącz tryb ciemny'} onClick={() => setDark(!dark)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
          <Button className="primary" onClick={startVisit}><Plus size={18} /> Nowa wizyta</Button>
        </div>
      </header>
      <div className="workspace">
        <nav className="sidebar" aria-label="Nawigacja główna">
          <NavLink to="/" end><House size={18} /> Ekran główny</NavLink>
          {modules.map(({ id, title, icon: Icon }) => (
            <NavLink key={id} to={`/${id}`}><Icon size={18} />{title}</NavLink>
          ))}
        </nav>
        <main className="content">
          <p className="release-notice">Wersja deweloperska v0.1.0 · Nie do zastosowania klinicznego</p>
          <div className="notice" role="status">{status}</div>
          <Routes>
            <Route index element={<Dashboard />} />
            {modules.map(({ id, title, Page }) => (
              <Route key={id} path={id} element={<ModulePage title={title}><Page /></ModulePage>} />
            ))}
            <Route path="*" element={<ModulePage title="Strona jest niedostępna" />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function Dashboard() {
  return (
    <>
      <h1>Moduły</h1>
      <div className="module-grid">
        {modules.map(({ id, title, icon: Icon }) => (
          <Link className="module-card" to={`/${id}`} key={id}>
            <span className="module-icon"><Icon size={24} /></span>
            <span>{title}</span>
            <ArrowUpRight className="module-arrow" size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </>
  )
}

function ModulePage({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <>
      <Link to="/" className="back"><ArrowLeft size={16} /> Ekran główny</Link>
      <h1>{title}</h1>
      {children}
    </>
  )
}
