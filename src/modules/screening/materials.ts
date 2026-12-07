// Illustrative examples supplied in TP spec v0.1 §3, pending source verification.
export const developmentalExamples = [
  ['2 mies.', 'Unosi głowę na brzuchu', 'Patrzy na poruszającego się opiekuna', 'Reaguje na głośny dźwięk', 'Uśmiech społeczny'],
  ['4 mies.', 'Stabilna głowa', 'Ogląda dłonie', 'Grucha', 'Chichocze'],
  ['6 mies.', 'Obraca się z brzucha na plecy', 'Sięga po zabawkę', 'Naprzemienne dźwięki', 'Rozpoznaje bliskich'],
  ['9 mies.', 'Siedzi samodzielnie', 'Szuka upuszczonego przedmiotu', 'Gaworzy', 'Reaguje na imię'],
  ['12 mies.', 'Wstaje przy podporze, chwyt pęsetowy', 'Wkłada przedmiot do pojemnika', 'Mama/tata, rozumie „nie”', 'Zabawy z opiekunem'],
  ['15 mies.', 'Kilka kroków', 'Układa dwa przedmioty', 'Jedno–dwa dodatkowe słowa', 'Naśladuje dzieci'],
  ['18 mies.', 'Chodzi samodzielnie', 'Naśladuje czynności', 'Co najmniej trzy dodatkowe słowa', 'Wskazuje interesujące rzeczy'],
  ['24 mies.', 'Biega, kopie piłkę', 'Manipuluje pokrywkami', 'Łączy co najmniej dwa słowa', 'Dostrzega emocje innych'],
  ['30 mies.', 'Podskakuje obunóż', 'Polecenia dwustopniowe', 'Około 50 słów', 'Zabawa obok dzieci i z nimi'],
  ['3 lata', 'Nawleka, używa widelca', 'Kopiuje okrąg po demonstracji', 'Podaje imię', 'Dołącza do zabaw'],
  ['4 lata', 'Łapie dużą piłkę', 'Rysuje postać z co najmniej trzema częściami', 'Zdania co najmniej czterowyrazowe', 'Odgrywa role'],
  ['5 lat', 'Skacze na jednej nodze', 'Liczy do dziesięciu', 'Opowiada historię', 'Przestrzega zasad zabawy'],
]

export const supplements: Record<string, string> = {
  TP06: 'W pierwszych miesiącach obserwuje się reakcje na głos i dźwięk. U starszych niemowląt można opisać kierunek reakcji. Szczegółowa tabela wieku wymaga zatwierdzenia.',
  TP07: 'Pola identyfikują zestaw lekarza. Treści słów i poleceń pozostają do uzupełnienia po ustaleniu praw.',
  TP15: 'Roboczy skrót MP: od szpotawości po urodzeniu przez zmianę osi w kolejnych latach do przejściowej koślawości. Nie jest to krzywa normy.',
  TP17: 'Oceniaj stadium I–V osobno dla piersi (M), narządów płciowych (G) i owłosienia łonowego (P). Objętość jądra zapisuj osobno. Szczegółowe opisy stadiów wymagają zatwierdzenia źródła.',
  TP19: 'Orientacyjne dane robocze MP: mleczne siekacze przyśrodkowe około 6–8 mies., pierwsze mleczne trzonowce 12–16 mies. Zalecenia dotyczące dawki i stężenia fluoru wymagają weryfikacji. Wpisz indywidualnie zatwierdzony tekst.',
  TP20: 'PTL i EAS to odrębne ścieżki wymagające walidacji. Kalkulator pokazuje wynik arytmetyczny i niespójności danych, bez klasyfikacji lub kwalifikacji do leczenia.',
}

export function developmentFields(values: Record<string, string>) {
  if (values.standard !== 'AAP/CDC') return []
  const group = developmentalExamples.findIndex(([age]) => age === values.exampleAge)
  if (group < 0) return []
  const domains = ['Motoryka', 'Poznawcze', 'Komunikacja', 'Społeczne']
  return developmentalExamples[group].slice(1).map((label, index) => ({
    key: `milestone${group}_${index}`, label: `${domains[index]} — ${label}`,
    options: ['Obserwowane', 'Zgłoszone przez opiekuna', 'Nieobecne', 'Niejednoznaczne', 'Nie oceniono', 'Nie dotyczy'],
  }))
}
