// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/app/App'
import { useVisit } from '../src/core/visit'
import { formatDocumentation } from '../src/core/documentation'

beforeEach(() => {
  useVisit.getState().resetVisit()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function renderApp(path = '/') {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

describe('POZ Assistant Pediatria', () => {
  it('opens each of the six modules from the home screen and links back', async () => {
    const user = userEvent.setup()
    renderApp()
    const content = within(screen.getByRole('main'))
    const titles = [
      'Bilanse zdrowia', 'Szczepienia ochronne', 'Antropometria',
      'Testy przesiewowe', 'Kwalifikacja do szczepień', 'Biblioteka zaleceń',
    ]
    expect(content.getAllByRole('link')).toHaveLength(6)
    for (const title of titles) {
      await user.click(content.getByRole('link', { name: title }))
      expect(content.getByRole('heading', { name: title, level: 1 })).toBeTruthy()
      const section = title === 'Testy przesiewowe' ? 'Katalog testów' : 'Stan modułu'
      expect(content.getByRole('heading', { name: section })).toBeTruthy()
      if (title === 'Testy przesiewowe') {
        for (const id of ['TP01', 'TP07', 'TP17', 'TP20']) {
          expect(content.getByRole('button', { name: `Rozpocznij ${id}` })).toBeTruthy()
        }
      }
      await user.click(content.getByRole('link', { name: 'Ekran główny' }))
      expect(content.getByRole('heading', { name: 'Moduły' })).toBeTruthy()
    }
  })

  it('copies only explicitly added sections from the documentation preview', async () => {
    const user = userEvent.setup()
    useVisit.getState().setDocumentation('screening', [
      { id: 'example', title: 'Test', text: 'Tekst techniczny.' },
      { id: 'empty', title: 'Puste', text: '  ' },
    ])
    renderApp('/balances')
    await user.click(screen.getByRole('button', { name: 'Kopiuj tekst' }))
    expect(await navigator.clipboard.readText()).toBe('Test\nTekst techniczny.')
    expect(screen.getByText('Skopiowano dokumentację.')).toBeTruthy()
  })

  it('keeps visit data after cancellation and clears all visit fields after confirmation', async () => {
    const user = userEvent.setup()
    const initialVisit = useVisit.getState().visit
    const store = useVisit.getState()
    store.updateDetails({
      visitDate: '2000-01-01', birthDate: '1999-01-01', sex: 'unspecified',
      prematurity: { gestationalWeeks: 1 }, measurements: { weightKg: 1 },
    })
    store.setModuleData('balances', { technicalTest: true })
    store.setDocumentation('balances', [{ id: 'test', title: '', text: 'Tekst techniczny.' }])
    const populatedVisit = useVisit.getState().visit
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    renderApp('/balances')
    const button = screen.getByRole('button', { name: 'Nowa wizyta' })
    await user.click(button)
    expect(useVisit.getState().visit).toEqual(populatedVisit)
    await user.click(button)
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(useVisit.getState().visit).toEqual(initialVisit)
    expect(formatDocumentation(useVisit.getState().visit.documentation)).toBe('')
    expect(screen.getByRole('heading', { name: 'Moduły' })).toBeTruthy()
  })

  it('switches between light and dark themes', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Włącz tryb ciemny' }))
    expect(screen.getByRole('main').closest('[data-theme]')?.getAttribute('data-theme')).toBe('dark')
    await user.click(screen.getByRole('button', { name: 'Włącz tryb jasny' }))
    expect(screen.getByRole('main').closest('[data-theme]')?.getAttribute('data-theme')).toBe('light')
  })
})
