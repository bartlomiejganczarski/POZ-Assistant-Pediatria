// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { useVisit } from '../src/core/visit'
import { Screening } from '../src/modules/screening/Screening'

afterEach(() => {
  cleanup()
  useVisit.getState().resetVisit()
  vi.restoreAllMocks()
})

it('zachowuje pomiary między testami, kopiuje potwierdzony opis i unieważnia go po zmianie wieku', async () => {
  const user = userEvent.setup()
  render(<Screening />)
  await user.type(screen.getByLabelText('Masa ciała (kg)'), '20')
  await user.type(screen.getByLabelText('Długość / wysokość (cm)'), '110')
  await user.click(screen.getByRole('button', {name:'Rozpocznij TP01'}))
  const exam = () => within(screen.getByRole('heading', {name:'TP01 · Antropometria', level:2}).closest('section')!)
  expect(exam().getByText('BMI: 16,5289 kg/m²')).toBeTruthy()
  expect(exam().getByText('Brak automatycznej interpretacji centylowej.')).toBeTruthy()
  await user.selectOptions(exam().getByLabelText('Wynik przesiewu'), 'Wymaga oceny lekarza')
  await user.click(exam().getByRole('button', {name:'Potwierdź wynik i przygotuj EDM'}))
  await user.click(exam().getByRole('button', {name:'Kopiuj do EDM'}))
  expect(await navigator.clipboard.readText()).toContain('Masa ciała: 20 kg')
  await user.click(screen.getByRole('button', {name:'Rozpocznij TP02'}))
  await user.click(screen.getByRole('button', {name:'Rozpocznij TP01'}))
  expect(exam().getByRole('button', {name:'Kopiuj do EDM'})).toBeTruthy()
  await user.selectOptions(screen.getByLabelText('Tryb'), 'Zestaw testów')
  expect((screen.getByLabelText('Potwierdzone badania') as HTMLTextAreaElement).value).toContain('TP01')
  await user.type(screen.getByLabelText('Wiek chronologiczny (dni)'), '1000')
  expect((screen.getByLabelText('Potwierdzone badania') as HTMLTextAreaElement).value).toBe('')
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  await user.click(screen.getByRole('button', {name:'Nowe badanie / Nowy pacjent'}))
  expect((screen.getByLabelText('Masa ciała (kg)') as HTMLInputElement).value).toBe('')
  expect(useVisit.getState().visit.moduleData.screening).toBeUndefined()
})
