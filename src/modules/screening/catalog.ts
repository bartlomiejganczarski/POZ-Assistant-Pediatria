export interface Field {
  key: string
  label: string
  kind?: 'number' | 'date'
  options?: string[]
  unit?: string
  allowZero?: boolean
}

export const field = (key: string, label: string): Field => ({ key, label })
export const numeric = (key: string, label: string, unit = '', allowZero = false): Field =>
  ({ key, label, unit, kind: 'number', allowZero })
export const choice = (key: string, label: string, ...options: string[]): Field => ({ key, label, options })
const yn = (key: string, label: string) => choice(key, label, 'Tak', 'Nie', 'Nie ustalono')
const stage = (key: string, label: string) => choice(key, label, 'I', 'II', 'III', 'IV', 'V', 'Nie oceniono')
const finding = (key: string, label: string) =>
  choice(key, label, 'Bez odchyleń', 'Odchylenie', 'Niejednoznaczny', 'Nie oceniono')
const pair = (make: (key: string, label: string) => Field, key: string, label: string) =>
  [make(key + 'R', label + ' — P'), make(key + 'L', label + ' — L')]
const lipidFields = ['TC', 'LDL-C', 'HDL-C', 'TG'].map((label, index) =>
  numeric(['tc', 'ldl', 'hdl', 'tg'][index], label, '', true))
const date = (key: string, label: string): Field => ({ key, label, kind: 'date' })
const location = (key: string, label: string) =>
  choice(key, label, 'W mosznie', 'Retrakcyjne', 'Niezstąpione palpacyjne', 'Niepalpacyjne', 'Ektopowe', 'Nie oceniono')
const bpReference = ['SBP', 'DBP'].flatMap((label) => [
  numeric(`centile${label}`, `Centyl ${label}`, '', true),
  numeric(`threshold${label}`, `Próg ${label}`, 'mmHg'),
])

interface TestDefinition {
  id: string
  title: string
  category: string
  purpose: string
  equipment: string
  method: string
  source: string
  fields: Field[]
  planned?: boolean
}

export const tests: TestDefinition[] = [
  { id: 'TP01', title: 'Antropometria', category: 'Wzrastanie', purpose: 'Pomiary, wskaźniki i zmiana w czasie.',
    equipment: 'Waga, przyrząd do pomiaru długości lub wysokości, taśma pomiarowa.',
    method: 'Zapisz pozycję i źródło pomiaru. Do obliczenia tempa używaj porównywalnych pomiarów. Korekty pozycji zależą od konkretnej normy.',
    source: 'MP B.2.7–B.2.8, Siatki Centylowe 2018', fields: [
      choice('position', 'Pozycja', 'Leżąca', 'Stojąca'), numeric('head', 'Obwód głowy', 'cm'),
      numeric('chest', 'Obwód klatki piersiowej', 'cm'), numeric('waist', 'Obwód talii', 'cm'),
      numeric('hip', 'Obwód bioder', 'cm'), numeric('previousHeight', 'Poprzednia długość / wysokość', 'cm'),
      numeric('previousWeight', 'Poprzednia masa', 'kg'), numeric('interval', 'Odstęp między pomiarami', 'lata'),
      field('origin', 'Źródło pomiarów'),
      ...['Masa', 'Wysokość', 'BMI', 'Głowa', 'Talia'].map((label, index) => numeric(`centile${index}`, `Centyl — ${label}`, '', true)),
      field('reference', 'Źródło i wersja centyli'),
    ] },
  { id: 'TP02', title: 'Ciśnienie tętnicze', category: 'Wzrastanie', purpose: 'Zapis pomiarów i średniej wybranych powtórzeń.',
    equipment: 'Aparat do pomiaru CT i właściwy mankiet.',
    method: 'Zapisz warunki i kończynę przy każdym pomiarze. Średnia obejmuje wyłącznie wybrane spójne pomiary. Metodyka MP wymaga weryfikacji.',
    source: 'MP B.2, D.3; Siatki Centylowe 2018', fields: [...bpReference, field('reference', 'Źródło i wersja normy'),
      field('heightSds', 'SDS wysokości i źródło'), field('risk', 'Objawy, wcześniejsze pomiary i czynniki ryzyka')] },
  { id: 'TP03', title: 'Rozwój psychomotoryczny', category: 'Rozwój', purpose: 'Ocena domen rozwoju, wywiadu i regresu.',
    equipment: 'Materiały dobrane do wieku i możliwości dziecka, np. klocki i książeczka.',
    method: 'Rozróżnij obserwacje lekarza i relację opiekuna. Odnotuj możliwości wykonania próby. Bez punktacji.',
    source: 'MP D.4.2 (D.4-1, D.4-2); AAP/CDC', fields: [
      choice('standard', 'Standard', 'AAP/CDC', 'Kanadyjski'), yn('regression', 'Regres rozwojowy'),
      yn('concern', 'Niepokój opiekuna'), field('limitations', 'Ograniczenia i dotychczasowe terapie'),
      ...['Motoryka duża', 'Motoryka mała i samoobsługa', 'Poznawcza', 'Komunikacja', 'Społeczno-emocjonalna'].flatMap((domain, i) =>
        [field(`observation${i}`, `${domain} — obserwacja lekarza`), field(`caregiver${i}`, `${domain} — relacja opiekuna`)]),
    ] },
  { id: 'TP04', title: 'Dysplazja stawów biodrowych', category: 'Narząd ruchu', purpose: 'Zapis badania bioder i czynników ryzyka.',
    equipment: 'Bezpieczne stanowisko do badania niemowlęcia.',
    method: 'Barlow dotyczy niestabilności, Ortolani wyczuwalnego nastawienia. Próby wymagają właściwego przeszkolenia i dobrania do wieku. Szczegóły metodyki do weryfikacji.',
    source: 'MP B.3.1', fields: [yn('family', 'Wywiad rodzinny'), yn('breech', 'Ułożenie miednicowe'),
      ...pair(finding, 'barlow', 'Barlow'), ...pair(finding, 'ortolani', 'Ortolani'),
      ...pair((key, label) => numeric(key, label, '°', true), 'abduction', 'Odwodzenie'),
      field('asymmetry', 'Asymetria, Galeazzi, fałdy i długość kończyn'),
      ...pair(field, 'usg', 'USG — data, wynik, typ Grafa'), field('prior', 'Dotychczasowe leczenie')] },
  { id: 'TP05', title: 'Czynniki ryzyka niedosłuchu', category: 'Słuch i mowa', purpose: 'Wywiad i dotychczasowa diagnostyka.',
    equipment: 'Dostępna dokumentacja przesiewu i diagnostyki.',
    method: 'Rozróżnij wynik każdego ucha, wklejkę, czynniki ryzyka oraz późniejszą diagnostykę.',
    source: 'MP B.4.1, B.4.3; JCIH do weryfikacji', fields: [...pair(field, 'newborn', 'Przesiew noworodkowy'),
      choice('label', 'Wklejka', 'Niebieska', 'Żółta', 'Nie ustalono'),
      ...['Niedosłuch w rodzinie', 'Czynniki okołoporodowe', 'Zakażenia', 'Ototoksyczność', 'Nawracające zapalenia ucha',
        'Niepokój opiekuna', 'Pozostałe czynniki ryzyka'].map((label, index) => yn(`risk${index}`, label)),
      field('details', 'Szczegóły ryzyka i diagnostyka audiologiczna')] },
  { id: 'TP06', title: 'Rozwój reakcji słuchowych', category: 'Słuch i mowa', purpose: 'Obserwacja reakcji na bodziec i wywiad.',
    equipment: 'Spokojne pomieszczenie i wyposażenie do obserwacji dobrane do wieku.',
    method: 'Zapisz bodziec i reakcję każdej strony. Obserwacja orientacyjna nie wyznacza progu słuchu.',
    source: 'MP B.4.1–B.4.4', fields: [field('stimulus', 'Bodziec'),
      ...pair((key, label) => choice(key, label, 'Obecna', 'Nieobecna', 'Niejednoznaczna', 'Nie oceniono'), 'response', 'Reakcja'),
      field('conditions', 'Warunki'), field('history', 'Reakcje na głos, imię i lokalizacja dźwięku — wywiad')] },
  { id: 'TP07', title: 'Badanie słuchu szeptem', category: 'Słuch i mowa', purpose: 'Rejestracja odpowiedzi i powtórzeń osobno dla uszu.',
    equipment: 'Ciche pomieszczenie i fizyczne materiały z zatwierdzonym zestawem.',
    method: 'Zapisz metodę, odległość, maskowanie i warunki oddzielnie dla każdej próby. Zweryfikowane słowa i kryteria do uzupełnienia.',
    source: 'MP B.4.5–B.4.6', fields: [] },
  { id: 'TP08', title: 'Rozwój mowy', category: 'Słuch i mowa', purpose: 'Opis rozumienia, ekspresji i komunikacji.',
    equipment: 'Materiały dobrane do wieku, w razie potrzeby.',
    method: 'Odnotuj źródło informacji, języki dziecka i kontekst wielojęzyczności. Ściągawka rozwojowa jest wspólna z TP03.',
    source: 'MP B.4, D.4.2', fields: [
      ...['Rozumienie', 'Ekspresja', 'Zasób słów', 'Budowanie wypowiedzi', 'Artykulacja / płynność',
        'Komunikacja niewerbalna', 'Języki', 'Opieka logopedyczna'].map((label, i) => field(`speech${i}`, label)),
      yn('regression', 'Regres'), yn('concern', 'Niepokój opiekuna'), field('origin', 'Źródło informacji')] },
  { id: 'TP09', title: 'Test Hirschberga', category: 'Wzrok', purpose: 'Porównanie położenia refleksów rogówkowych.',
    equipment: 'Latarka.', method: 'Zapisz fiksację i porównaj położenie refleksów. Brak fiksacji ogranicza wiarygodność próby.',
    source: 'MP B.5.3', fields: [...pair((key, label) => choice(key, label, 'Centralny', 'Nosowy', 'Skroniowy', 'Pionowy', 'Inny', 'Nie oceniono'), 'reflex', 'Refleks'),
      yn('symmetry', 'Symetria'), yn('fixation', 'Fiksacja')] },
  { id: 'TP09a', title: 'Czerwony refleks', category: 'Wzrok', purpose: 'Zapis wyglądu refleksu każdego oka.',
    equipment: 'Oftalmoskop bezpośredni.', method: 'Porównaj refleksy obu źrenic w odpowiednich warunkach i zapisz oddzielną ocenę każdego oka. Szczegółowa metodyka wymaga weryfikacji.',
    source: 'MP B.5.2', fields: [field('method', 'Metoda'), ...pair((key, label) =>
      choice(key, label, 'Obecny', 'Brak', 'Leukokoria', 'Zacienienie', 'Nie oceniono'), 'reflex', 'Refleks'),
      ...pair(field, 'appearance', 'Kolor i jednorodność'), yn('symmetry', 'Symetria')] },
  { id: 'TP10', title: 'Cover test', category: 'Wzrok', purpose: 'Zapis ruchów nastawczych w poszczególnych fazach próby.',
    equipment: 'Zasłonka i cel fiksacji.', method: 'Zapisz próbę do bliży lub dali, fazę, oko obserwowane i ruch. Rozróżnij cover-uncover i alternate cover.',
    source: 'MP B.5.3', fields: [choice('distance', 'Badanie do', 'Bliży', 'Dali'),
      choice('method', 'Metoda', 'Cover-uncover', 'Alternate cover'), yn('fixation', 'Fiksacja'),
      choice('correction', 'Korekcja', 'sc', 'cc'), field('cooperation', 'Współpraca'),
      ...pair(field, 'cover', 'Ruch obserwowany przy zasłonięciu drugiego oka'),
      ...pair(field, 'uncover', 'Ruch obserwowany przy odsłonięciu tego oka')] },
  { id: 'TP11', title: 'Ostrość wzroku do dali', category: 'Wzrok', purpose: 'Zapis OP/OL i przeliczenie ostrości na logMAR.',
    equipment: 'Fizyczne optotypy i zasłonka.', method: 'Użyj odległości i kryterium zaliczenia właściwych dla fizycznej tablicy. Wpisz zapis dziesiętny lub ułamek.',
    source: 'MP B.5.4', fields: [field('chart', 'Typ tablicy'), numeric('distance', 'Odległość', 'm'),
      ...pair(field, 'acuity', 'Ostrość wzroku'), ...pair((key,label) => choice(key,label,'sc','cc'), 'correction', 'Korekcja'),
      ...pair(field, 'symbols', 'Rozpoznane znaki i objawy')] },
  { id: 'TP11b', title: 'Ostrość wzroku do bliży', category: 'Wzrok', purpose: 'Zapis wyniku w oryginalnej skali karty.',
    equipment: 'Fizyczna karta do badania bliży.', method: 'Zapisz narzędzie, odległość, korekcję i każdy wynik w skali użytej karty.',
    source: 'MP B.5.5', fields: [field('chart','Typ karty i skala'), numeric('distance','Odległość','cm'),
      ...pair(field,'acuity','Ostrość wzroku'), ...pair((key,label) => choice(key,label,'sc','cc'),'correction','Korekcja'), field('cooperation','Współpraca')] },
  { id: 'TP12', title: 'Widzenie barw', category: 'Wzrok', purpose: 'Zapis wyniku badania fizycznymi tablicami.',
    equipment: 'Fizyczne tablice i oświetlenie zgodne z instrukcją.', method: 'Zapisz wydanie i odpowiedzi. Stosuj metodykę używanego wydania.',
    source: 'MP B.5.6', fields: [field('edition','Wydanie tablic'), field('plates','Numery tablic i odpowiedzi'), field('conditions','Warunki badania')] },
  { id: 'TP13', title: 'Boczne skrzywienie kręgosłupa', category: 'Narząd ruchu', purpose: 'Ocena asymetrii i rotacji tułowia.',
    equipment: 'Pion, opcjonalnie fizyczny skoliometr.', method: 'Zapisz postawę, przebieg pionu i obserwację w skłonie (test Adamsa). ATR opisuj z poziomem i kierunkiem.',
    source: 'MP B.3.3', fields: [finding('axis','Oś kręgosłupa'), finding('plumb','Pion'), finding('adams','Test Adamsa'),
      field('asymmetry','Asymetria barków, łopatek, talii i miednicy'),
      numeric('thoracic','ATR piersiowy','°',true), numeric('lumbar','ATR lędźwiowy','°',true), field('direction','Poziom i kierunek ATR')] },
  { id: 'TP14', title: 'Nadmierna kifoza piersiowa', category: 'Narząd ruchu', purpose: 'Ocena ukształtowania i korektywności kifozy.',
    equipment: 'Pion.', method: 'Zapisz relację pionu do kifozy w widoku bocznym oraz korektywność i objawy.',
    source: 'MP B.3.4', fields: [finding('plumb','Relacja pionu do kifozy'), field('flexion','Ocena w skłonie'),
      field('flexibility','Korektywność'), field('symptoms','Ból i sztywność')] },
  { id: 'TP15', title: 'Ustawienie osi kończyn dolnych', category: 'Narząd ruchu', purpose: 'Zapis osi i właściwej odległości.',
    equipment: 'Przyrząd do pomiaru odległości.', method: 'Rozróżnij odległość międzykostkową przy ocenie koślawości i międzykłykciową przy ocenie szpotawości.',
    source: 'MP B.3.2', fields: [choice('alignment','Oś','Neutralna','Koślawa','Szpotawa','Asymetryczna','Niepewna'),
      numeric('ankle','Odległość międzykostkowa','cm',true), numeric('knee','Odległość międzykłykciowa','cm',true),
      ...pair(field,'finding','Ustalenia'), field('symptoms','Ból, dynamika, chód')] },
  { id: 'TP16', title: 'Ustawienie pięt i wysklepienie stóp', category: 'Narząd ruchu', purpose: 'Oddzielna ocena obu pięt i stóp.',
    equipment: 'Pion i przyrząd do pomiaru odległości.', method: 'Zapisz odchylenie i kierunek pionu względem pięty. Opisz wysklepienie i korektywność oddzielnie.',
    source: 'MP B.3.2', fields: [...pair((key,label) => numeric(key,label,'cm',true),'deviation','Odchylenie'),
      ...pair((key,label) => choice(key,label,'Przyśrodkowo','Bocznie','Bez odchylenia'),'direction','Kierunek'),
      ...pair(field,'arch','Wysklepienie'), ...pair(field,'flex','Korektywność'), field('symptoms','Wspięcie, ból i sprawność')] },
  { id: 'TP16a', title: 'Ocena chodu', category: 'Narząd ruchu', purpose: 'Planowana ocena wzorca chodu.',
    equipment: 'Do opracowania.', method: 'Metodyka do uzupełnienia.', source: 'MP B.3.5', fields: [], planned: true },
  { id: 'TP17', title: 'Dojrzewanie według Tannera', category: 'Dojrzewanie', purpose: 'Niezależny zapis stadiów i dynamiki dojrzewania.',
    equipment: 'Opcjonalnie orchidometr Pradera.', method: 'Zachowaj intymność, uwzględnij zgodę i możliwość odmowy. Zapisz M, G i P niezależnie.',
    source: 'MP D.8; źródła zewnętrzne do weryfikacji', fields: [stage('m','Stadium M'), stage('g','Stadium G'), stage('p','Stadium P'),
      ...pair((key,label) => numeric(key,label,'ml'),'volume','Objętość jądra'),
      yn('axillary','Owłosienie pachowe'), yn('menarche','Menarche'), numeric('menarcheAge','Wiek menarche','lata'),
      numeric('onset','Wiek początku dojrzewania','lata'), numeric('growth','Tempo wzrastania','cm/rok',true), field('dynamics','Dynamika i uwagi')] },
  { id: 'TP18', title: 'Badanie w kierunku wnętrostwa', category: 'Dojrzewanie', purpose: 'Zapis lokalizacji i badania każdego jądra.',
    equipment: 'Stanowisko zapewniające ciepło i intymność.', method: 'Zapisz aktualną i wcześniejszą lokalizację oraz możliwość sprowadzenia. Niepalpacyjne nie oznacza nieobecne.',
    source: 'MP; EAU Paediatric Urology (EXT-DRAFT)', fields: [...pair(location,'location','Aktualna lokalizacja'),
      ...pair(location,'previous','Wcześniejsza lokalizacja'), ...pair(field,'reducible','Sprowadzenie i pozostawanie w mosznie'),
      field('associated','Moszna, objawy, wady, konsultacje i zabiegi')] },
  { id: 'TP19', title: 'Uzębienie i profilaktyka próchnicy', category: 'Jama ustna', purpose: 'Ocena stanu jamy ustnej i ręczny plan dla opiekuna.',
    equipment: 'Oświetlenie i wyposażenie gabinetu.', method: 'Odnotuj stan uzębienia, higienę i opiekę stomatologiczną. Zalecenia dla rodziców zatwierdza lekarz.',
    source: 'MP D.7.1–D.7.2', fields: [yn('first','Wyrżnął się pierwszy ząb'), numeric('count','Liczba zębów','',true),
      choice('dentition','Uzębienie','Mleczne','Mieszane','Stałe'), finding('hygiene','Higiena'), yn('caries','Podejrzenie próchnicy'),
      field('exam','Płytka, dziąsła, śluzówka, zgryz i objawy'), field('risk','Dieta, pasta, fluor i ryzyko'),
      field('care','Opieka stomatologiczna')] },
  { id: 'TP20', title: 'Lipidogram i hipercholesterolemia rodzinna', category: 'Metaboliczne', purpose: 'Zapis dwóch lipidogramów oraz wywiadu rodzinnego.',
    equipment: 'Wyniki laboratorium.', method: 'Zapisz jednostki, daty i warunki badań. Porównanie frakcji wymaga zgodnych jednostek.',
    source: 'PTL 2025 i EAS 2026 (EXT-DRAFT), Dz.U. 2025 poz. 584 do audytu', fields: [
      date('date','Data badania'), choice('unit','Jednostka','mg/dl','mmol/l'), yn('fasting','Na czczo'),
      ...lipidFields, field('ldlMethod','Metoda LDL w laboratorium'),
      date('previousDate','Data drugiego lipidogramu'), choice('previousUnit','Jednostka drugiego lipidogramu','mg/dl','mmol/l'),
      yn('previousFasting','Drugie badanie na czczo'),
      ...lipidFields.map((f) => ({...f, key: `previous_${f.key}`, label: `Drugie badanie — ${f.label}`})),
      yn('variant','Patogenny wariant u rodzica'), yn('fh','FH w rodzinie'),
      field('family','Wywiad rodzinny — zdarzenie, wiek i płeć, TC/LDL rodzica'),
      field('history','Leczenie, objawy i wtórne przyczyny')] },
]

export const panels = [
  ['Patronaż 1–4 tyg.', '01 03 04 05 06 09a 18 19'],
  ['2–6 miesięcy', '01 03 04 05 06 08 09 09a 10 18 19'],
  ['9 miesięcy', '01 03 05 06 08 09 10 18 19'],
  ['12 miesięcy', '01 02 03 05 06 08 09 10 18 19'],
  ['2 lata', '01 02 03 05 06 08 09 10 18 19'],
  ['4 lata', '01 02 03 05 06 07 08 09 10 11 15 16 18 19'],
  ['5 lat', '01 02 03 15 16 18 19'],
  ['Zerówka / odpowiedni bilans w I SP', '01 02 03 05 06 07 08 09 10 11 13 15 16 18 19 20'],
  ['III SP', '01 02 11 12 13 17 18 19'],
  ['VII SP', '01 02 07 11 13 14 17 18 19'],
  ['I ponadpodstawowa', '01 02 11 13 14 17 18 19'],
  ['Ostatnia klasa (do 19 lat wg warunków rozporządzenia)', '01 02 11 17 18 19'],
].map(([label, ids]) => ({label, ids: ids.split(' ').map((id) => 'TP' + id)}))

export const pressureFields = [
  numeric('sbp','SBP','mmHg'), numeric('dbp','DBP','mmHg'), numeric('pulse','Tętno','/min'),
  choice('method','Metoda','Oscylometryczna','Osłuchowa'), choice('limb','Kończyna','Prawe ramię','Lewe ramię','Prawa noga','Lewa noga'),
  field('cuff','Mankiet'), field('conditions','Pozycja i warunki'),
]
export const whisperFields = [
  choice('method','Metoda','Pokaż, co słyszysz','Powtórz, co słyszysz'), choice('side','Ucho','Prawe','Lewe'),
  field('set','Identyfikator i wersja własnego zestawu'), numeric('distance','Odległość','m'),
  yn('quiet','Ciche pomieszczenie'), yn('masked','Maskowanie drugiego ucha'),
  yn('hidden','Bez podglądania ust'), field('conditions','Współpraca i pozostałe warunki'),
]
