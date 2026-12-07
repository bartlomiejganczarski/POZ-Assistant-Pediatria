# POZ Assistant Pediatria — testy przesiewowe

**Wersja 0.1 — specyfikacja do implementacji prototypu, 2026-12-06**  
**Status: projekt wymagań, nie zatwierdzony klinicznie system wspomagania decyzji.**

## 0. Instrukcja dla Codex

Dokument konsoliduje uzgodnienia z rozmowy projektowej TP01–TP20. Nie stanowi ponownego pełnego audytu podręcznika ani aktualnego tekstu jednolitego prawa. Źródła MP podano jako odsyłacze do prywatnych zrzutów użytkownika. Nie zakładaj, że agent kodujący ma do nich dostęp. Nie pobieraj ani nie publikuj prywatnych materiałów bez zgody. Nie kopiuj pełnych tabel lub ilustracji chronionych prawem autorskim do dystrybuowanej aplikacji bez ustalenia uprawnień.

**Oznaczenia:** `REQ` — wymaganie funkcjonalne wynikające z uzgodnień; `MP-DRAFT` — robocze streszczenie wcześniejszego odczytu MP, do weryfikacji z oryginałem przed aktywacją; `EXT-DRAFT` — reguła z wytycznych zewnętrznych lub propozycja kliniczna, do walidacji; `TODO` — brak danych / otwarta decyzja. Nie traktuj `MP-DRAFT` ani `EXT-DRAFT` jako zatwierdzonych reguł. W tej wersji żaden moduł nie ma formalnej akceptacji klinicznej do użycia na pacjentach. Obliczenia czysto matematyczne można implementować z testami. Reguły kliniczne mogą działać w trybie demonstracyjnym na fikcyjnych danych, wyraźnie oznaczone; tryb kliniczny blokuje niezatwierdzone reguły i wyświetla „wymaga oceny lekarza”. Nie uzupełniaj luk za pomocą LLM ani przypadkowych źródeł.

### 0.1. Zakres MVP

- Webowy podręczny asystent lekarza POZ: moduły dostępne samodzielnie i w kontekście wizyty bilansowej; wspólne dane, podgląd tekstu i kopiowanie do EDM.
- Instrukcje przeprowadzenia testu, wyposażenie, warunki badania, interpretacja i źródła dostępne jednym kliknięciem; ściągawki także w globalnym menu.
- **Bez cyfrowych optotypów, tablic Ishihary jako testu, generatora dźwięków o deklarowanym dB, pomiaru zeza kamerą i innych imitacji sprzętu diagnostycznego.** Ilustracje wyłącznie poglądowe, nie do pomiaru. Właściwe badanie odbywa się przy użyciu sprzętu fizycznego.
- Brak danych identyfikacyjnych pacjenta (PESEL, imię i nazwisko, adres); domyślnie stan sesji w pamięci, bez wysyłania danych klinicznych do usług zewnętrznych, bez telemetrii treści i bez trwałego przechowywania. Brak automatycznego zapisu do EDM; kopiowanie świadomie przez lekarza. Ewentualna historia pomiarów w sesji wprowadzana ręcznie; trwała historia wymaga osobnego projektu prywatności.
- Architektura neutralna technologicznie: komponenty interfejsu odseparowane od czystych funkcji kalkulacyjnych i wersjonowanej bazy reguł. Nie narzucam frameworka ani hostingu.
- Rozdziel wymogi rozporządzenia, rekomendacje MP i opcjonalne rozszerzenia. Nie oznaczaj całego panelu jako obowiązkowego. Nie ustawiaj wyników domyślnie na prawidłowe.

## 1. Wspólny model danych i UX

Proponowane typy (pseudokod TypeScript, kontrakt logiczny, nie gotowa biblioteka):

```ts
type Assessment = 'not_assessed' | 'normal' | 'abnormal' | 'uncertain' | 'not_applicable' | 'deferred';
type RiskAnswer = 'unknown' | 'yes' | 'no';
type Origin = 'measured' | 'observed' | 'caregiver_report' | 'patient_report' | 'prior_documentation';
type ScreenResult = 'not_done' | 'incomplete' | 'unreliable' | 'negative' | 'positive' | 'clinician_review';
type RuleStatus = 'draft' | 'verified' | 'clinically_approved' | 'retired';
type SexForReference = 'female' | 'male' | 'not_specified';
interface Source { id: string; title: string; section?: string; url?: string; edition?: string; updatedAt?: string; verifiedAt?: string; accessedAt?: string; }
interface Rule { id: string; version: string; sourceIds: string[]; status: RuleStatus; appliesTo: string; validationNotes: string; }
interface Finding<T> { value: T | null; origin?: Origin; note?: string; }
interface VisitContext { ageDays: number | null; completedYears?: number; referenceSex: SexForReference; gestationalWeeks?: number; gestationalDays?: number; visitType?: string; previousMeasurements?: unknown[]; }
interface TestResult { testId: string; status: ScreenResult; findings: unknown; ruleIds: string[]; alerts: string[]; proposedActions: string[]; selectedActions: string[]; clinicianAssessment?: string; notes?: string; }
```

REQ: wiek dokładny wyrażony w dniach lub wyliczany lokalnie z dat, bez zachowywania daty urodzenia. Ukończone lata/miesiące wyliczać kalendarzowo, nie z zaokrąglenia wieku dziesiętnego. Wcześniactwo: przechowywać wiek chronologiczny i skorygowany, nie nadpisywać jednego drugim. Płeć do norm nie może być zgadywana; brak właściwej normy oznacza brak klasyfikacji.

REQ: wspólny panel kontekstowy (wiek, dane z TP01, wywiad okołoporodowy/rodzinny), sekcja właściwych prób, podgląd wyniku, jawne źródło i wersja, dalsze postępowanie wybierane przez lekarza, tekst do EDM. Przełączanie modułu nie kasuje innych wyników; rozpoczęcie nowej wizyty usuwa dane poprzedniej. Zmiana wieku, strony, metody lub zestawu unieważnia zależne potwierdzenia, nie przenosi starych wyników na nowy kontekst.

REQ: wyniki prawidłowe dopiero po potwierdzeniu kompletności i wiarygodności. Nieprawidłowość może być sygnalizowana pomimo niekompletności, lecz z informacją o ograniczeniu badania. Osobno wynik testu, czynnik ryzyka, rozpoznanie kliniczne, zalecenie. Nie wykluczaj choroby na podstawie ujemnego przesiewu. Nie generuj skierowania ani rozpoznania ICD automatycznie. Alert nie może znikać dlatego, że inne badanie wyszło prawidłowo.

REQ: obsługa jednostek, przecinka dziesiętnego, pustych pól, wartości nieprawidłowych i niespójnych. Nie zamieniaj pustego pola na zero. Dane demonstracyjne tylko w osobnym trybie. Brak domyślnego potwierdzenia wykonania badania. Nie traktuj `not_applicable` jako `normal`. Ocena jakości nie jest zastępowana oceną współpracy.

## 2. Katalog i harmonogram

| ID | Nazwa | Grupa |
|---|---|---|
| TP01 | Antropometria | Wzrastanie |
| TP02 | Ciśnienie tętnicze | Wzrastanie |
| TP03 | Rozwój psychomotoryczny | Rozwój |
| TP04 | Dysplazja stawów biodrowych | Narząd ruchu |
| TP05 | Czynniki ryzyka niedosłuchu | Słuch i mowa |
| TP06 | Reakcje słuchowe | Słuch i mowa |
| TP07 | Badanie szeptem | Słuch i mowa |
| TP08 | Rozwój mowy | Słuch i mowa |
| TP09 | Hirschberg | Wzrok |
| TP09a | Czerwony refleks | Wzrok, dodatkowy |
| TP10 | Cover test | Wzrok |
| TP11 | Ostrość wzroku do dali | Wzrok |
| TP11b | Ostrość do bliży | Wzrok, dodatkowy |
| TP12 | Widzenie barw | Wzrok |
| TP13 | Skolioza | Narząd ruchu |
| TP14 | Kifoza piersiowa | Narząd ruchu |
| TP15 | Oś kończyn dolnych | Narząd ruchu |
| TP16 | Ustawienie pięt i stóp | Narząd ruchu |
| TP16a | Ocena chodu | Narząd ruchu, dodatkowy, do opracowania |
| TP17 | Dojrzewanie płciowe | Dojrzewanie |
| TP18 | Wnętrostwo | Dojrzewanie / układ moczowo-płciowy |
| TP19 | Uzębienie i próchnica | Jama ustna |
| TP20 | Lipidogram / FH | Metaboliczne |

### 2.1. Robocza matryca wizyt

Poniżej indeks planowanych paneli, NIE potwierdzony wykaz świadczeń obowiązkowych. Poszczególne próby zależą od wieku i wskazań. Lekarz może wybrać inne moduły ręcznie.

| Wizyta | Moduły do rozważenia |
|---|---|
| Patronaż 1–4 tyg. | TP01,03,04,05,06,09a,18,19; TP02 wg ryzyka |
| 2–6 mies. (wizyty szczepienne) | TP01,03,04,05,06,08,09,09a,10 od odpowiedniego wieku,18,19; TP02 wg ryzyka |
| 9 mies. | TP01,03,05,06,08,09,10,18,19 |
| 12 mies. | TP01,02,03,05,06,08,09,10,18,19 |
| 2 lata | TP01,02,03,05,06,08,09,10,18,19 |
| 4 lata | TP01,02 (MP),03,05,06,07,08,09,10,11,15,16,18,19 |
| 5 lat (gdy nie odbywa przygotowania przedszkolnego) | TP01,02,03,15,16,18,19; słuch/wzrok wg wskazań |
| Zerówka / odpowiedni bilans w I SP | TP01,02,03,05,06,07,08,09,10,11,13,15,16,18,19,20 |
| III SP | TP01,02,11,12,13,17,18,19 |
| VII SP | TP01,02,07,11,13,14,17,18,19 |
| I ponadpodstawowa | TP01,02,11,13,14,17,18,19 |
| Ostatnia klasa (do 19 lat wg warunków rozporządzenia) | TP01,02,11,17,18,19 |

TODO: audyt każdej pozycji z aktualnym rozporządzeniem i MP, z rozróżnieniem lekarz/pielęgniarka POZ/pielęgniarka szkolna. I i V SP jako terminy wybranych testów pielęgniarskich nie oznaczają dodatkowego bilansu lekarskiego. Mapowanie dawnych nazw klas, odroczenie zerówki, uniknięcie powtórzenia tej samej wizyty. Nie koduj tabeli jako obowiązującego prawa.

## 3. Moduły

### TP01 — antropometria

**Wejścia:** wiek, płeć do norm, wiek ciążowy (tyg. + dni), masa kg, długość/wysokość cm, pozycja pomiaru (leżąca/stojąca), obwody głowy, klatki piersiowej, talii i bioder cm, wcześniejsze pomiary z datą lub odstępem, opcjonalna wysokość rodziców, źródło pomiaru i uwagi.

**Metodyka MP-DRAFT:** długość w leżeniu u niemowląt, wysokość stojąc po uzyskaniu stabilnej pozycji; korekta różnicy długość/wysokość zgodnie z konkretną normą (wcześniejsza propozycja −0,7 cm, gdy dziecko >2 lat zmierzono na leżąco — zweryfikować granicę i konwersję odwrotną). Obwód głowy dwa pomiary, średnia; talia według metodyki wybranej normy, biodra maksymalny obwód pośladków. Obwód klatki jako pole pomiarowe niezależnie od dostępności norm.

**Obliczenia:** BMI = kg/(cm/100)^2; WHtR = talia/wysokość; WHR = talia/biodra; MPH = (wzrost matki + wzrost ojca ±13 cm)/2 (plus dla chłopca); tempo wzrastania = różnica wysokości / odstęp lat, przyrost masy odpowiednio do okresu. Wiek skorygowany = wiek chronologiczny minus czas brakujący do 40 tyg. ciąży; okres stosowania zależy od normy i celu. Nie obcinaj wyniku do zera bez jawnej reguły. MPH to orientacyjny wzrost docelowy, nie prognoza końcowa.

**Normy planowane:** Fenton 2013 dla wcześniaków we właściwym zakresie wieku postmenstruacyjnego; WHO dla małych dzieci (w uzgodnieniu granica 3 lat, zakres obwodu głowy do 5 lat); OLA/OLAF w wieku 3–18 lat, tam gdzie dostępne; talia/biodra wg odpowiedniej normy. Wersja, zakres i sposób przejścia norm wymagają walidacji. Nigdy nie ekstrapoluj.

**Reguły MP-DRAFT z B.2.7:** wysokość <10. lub >97. centyla; głowa <10. lub >90. centyla; BMI <5. lub ≥85. centyla (85–<95 nadwaga, ≥95 otyłość w tym schemacie przesiewowym). Talia >90. centyla w odpowiednim wieku. Progi dotyczą konkretnego schematu MP, nie są uniwersalną definicją kliniczną. Nie koduj starszych bezwzględnych progów talii, dopóki nie zweryfikowano wieku i płci. Masa jako pomiar, nie samodzielne kryterium ujemnego testu.

**EDM:** „Masa [kg], [długość/wysokość] [cm], BMI [wartość]. [Obwody]. [Centyle/z-score ze wskazaniem normy]. [Interpretacja zatwierdzona przez lekarza].”

**TODO:** dane LMS, Fenton, WHO, OLA/OLAF, licencje, testy referencyjne, prędkość wzrastania, centyle talii; wykresy rzeczywistych danych. Źródła MP B.2.7/B.2.8 oraz Siatki Centylowe 2018.

### TP02 — ciśnienie tętnicze

**Wejścia:** wiek, płeć, wysokość i jej z-score z TP01; pozycja, kończyna, mankiet, metoda oscylometryczna/osłuchowa, pomiary SBP/DBP I–III i dodatkowe, HR, warunki pomiaru, objawy, czynniki ryzyka <3 lat, wcześniejsze pomiary.

**MP-DRAFT:** odpoczynek 5–10 min, prawe ramię podparte na poziomie serca, mankiet odpowiedni do ramienia, odstęp 1–2 min, średnia II i III, podwyższony wynik oscylometryczny zweryfikować osłuchowo. Nie mieszaj metod ani kończyn w jednej średniej. Dodatkowe pomiary czterech kończyn osobno. Wersja docelowa ma określić właściwe wymiary komory (długość 80–100% obwodu; szerokość wg zweryfikowanej wytycznej), a nie wymuszać niepewne kryterium długości ramienia z wcześniejszej odpowiedzi.

**Ryzyko <3 lat:** wcześniactwo/mała masa urodzeniowa/intensywna terapia, wady wrodzone, choroby nerek i układu moczowego, nowotwory, przeszczep, leki zwiększające CT, choroby predysponujące. Brak oceny ≠ brak ryzyka.

| Klasa robocza MP | <16 lat | ≥16 lat |
|---|---|---|
| Niepodwyższone | <90. c. | SBP <120 i DBP <70 |
| Wysokie prawidłowe / podwyższone | ≥90. do <95. c. | SBP 120–139 lub DBP 70–89 |
| NT I | ≥95. do 99. c. +5 mmHg | SBP 140–159 lub DBP 90–99 |
| NT II | >99. c. +5 mmHg | SBP 160–179 lub DBP 100–109 |
| NT III | nie wyróżnia się | SBP ≥180 lub DBP ≥110 |

Klasa wyniku to wyższa kategoria SBP/DBP. Progi „lub” nie mogą przesłaniać wyższej kategorii. To robocza klasyfikacja MP, do weryfikacji z PTNT/PTK i ESH; szczególnie granica 99.c.+5 i ewentualny limit wartości bezwzględnych u młodszych. Nie stosować do niemowląt bez odpowiedniej normy. Brak automatycznego rozpoznania NT. Proponowane postępowanie MP: wysokie prawidłowe kontrola za 6 mies.; NT I kontrola za 7 dni, kolejna za 7 dni; utrzymujące się wartości w 3 różnych dniach diagnostyka; NT II i cięższe pilna ocena; objawy alarmowe — pilna ocena szpitalna. Nie aktywować automatycznych terminów dopóki nie rozstrzygnięto niespójności progu 120/70 vs starszego 130/85 u ≥16 lat.

**Dane referencyjne:** Siatki 2018 — chłopcy str. 7, 27–38, dziewczęta +38 stron. Model regresji 37–38 / 75–76 uwzględniający wysokość; tablice 29–30 / 67–68; normy <3 lat z osobnych danych. Wiek-only LMS nie zastępuje modelu wieku i wysokości. TODO: tabele D.3-1/D.3-2 MP, granice i współczynniki, sprawdzenie przykładu z publikacji.

**EDM:** „CT [SBP/DBP] mmHg (średnia z [n], [metoda], [kończyna]); HR […]. [Centyle, norma]. [Kategoria wyniku, wiarygodność, plan].”

### TP03 — rozwój psychomotoryczny

**REQ:** globalna ściągawka + widok właściwy dla wieku + interaktywna ocena, z jednej bazy. Dwa oddzielne standardy z D.4.2 MP: tabela D.4-1 (kanadyjska, z oznaczeniami siły danych A–E; nie wszystkie pozycje odpowiadają 90% dzieci), tabela D.4-2 (AAP/CDC, umiejętności osiągane przez ≥75% dzieci). AAP jako proponowany szybki widok, kanadyjski jako rozszerzony; nie mieszać progów. Nie są zwalidowanymi kwestionariuszami przesiewowymi.

**Domeny:** motoryka duża, mała/samoobsługa, poznawcza, komunikacja, społeczno-emocjonalna; zachować oryginalną domenę źródłową przy mapowaniu do wspólnego UI. Wiek skorygowany wg zatwierdzonej polityki. Wiek wybierany automatycznie według ostatniego osiągniętego przedziału, bez uznawania umiejętności z przyszłego wieku za zaległość; nawigacja między grupami.

**Pola:** dla każdego kamienia `observed_present`, `reported_present`, `absent`, `uncertain`, `not_assessed`, `not_applicable` z przyczyną. Niepokój opiekuna, regres, niepełnosprawności sensoryczne/ruchowe, dotychczasowe terapie, możliwość badania. Próby alternatywne dostosowane do dziecka; brak możliwości wykonania testu wzrokowego nie oznacza deficytu poznawczego.

**Przykłady poglądowe (AAP/CDC, do kontroli z tabelą; nie kompletna baza):**

| Wiek | Motoryka | Poznawcze | Komunikacja | Społeczne |
|---|---|---|---|---|
| 2 mies. | unosi głowę na brzuchu | patrzy na poruszającego się opiekuna | reaguje na głośny dźwięk | uśmiech społeczny |
| 4 mies. | stabilna głowa | ogląda dłonie | grucha | chichocze |
| 6 mies. | obraca się z brzucha na plecy | sięga po zabawkę | naprzemienne dźwięki | rozpoznaje bliskich |
| 9 mies. | siedzi samodzielnie | szuka upuszczonego przedmiotu | gaworzy | reaguje na imię |
| 12 mies. | wstaje przy podporze, chwyt pęsetowy | wkłada przedmiot do pojemnika | mama/tata, rozumie „nie” | zabawy z opiekunem |
| 15 mies. | kilka kroków | układa 2 przedmioty | 1–2 dodatkowe słowa | naśladuje dzieci |
| 18 mies. | chodzi samodzielnie | naśladuje czynności | ≥3 dodatkowe słowa | wskazuje interesujące rzeczy |
| 24 mies. | biega, kopie piłkę | manipuluje pokrywkami | łączy ≥2 słowa | dostrzega emocje innych |
| 30 mies. | podskakuje obunóż | polecenia dwustopniowe | około 50 słów | zabawa obok dzieci i z nimi |
| 3 lata | nawleka, używa widelca | kopiuje okrąg po demonstracji | podaje imię | dołącza do zabaw |
| 4 lata | łapie dużą piłkę | rysuje postać ≥3 części | zdania ≥4-wyrazowe | odgrywa role |
| 5 lat | skacze na jednej nodze | liczy do 10 | opowiada historię | przestrzega zasad zabawy |

**Interpretacja:** regres — alert pilnej oceny; nieosiąganie umiejętności/niepokój opiekuna — pogłębiona ocena, nie diagnoza; brak wiarygodnej próby — niejednoznaczny. Brak autorskiej punktacji. Wyposażenie: bezpieczne zabawki, klocki, książeczka, piłka, papier i kredki, kubek, łyżeczka; bezpieczeństwo w zależności od wieku.

**EDM:** „Ocena rozwoju wg [standard]. W ocenionym zakresie [domeny i faktyczne ustalenia]. [Regres/niepokój, jeśli oceniono]. [Plan].”

**TODO:** pełne rekordy obu tabel (wiek, domena, próba, opis, źródło, jakość danych, objawy alarmowe), adaptacje, osobne walidowane narzędzia np. M-CHAT-R/F dopiero po analizie licencji i instrukcji. Źródło D.4.2.

### TP04 — DDH

**Wejścia:** wywiad rodzinny pierwszego stopnia, ułożenie miednicowe/poród pośladkowy, wcześniejsza niestabilność, wiek; obustronnie Barlow, Ortolani, odwodzenie w stopniach lub ocena kliniczna, asymetria odwodzenia, Galeazzi, fałdy, długość kończyn; USG data/wynik/typ Grafa osobno P/L, wcześniejsze leczenie.

**MP-DRAFT:** spokojne dziecko na plecach, delikatne badanie. Barlow — ocena wyważania; Ortolani — wyczuwalne nastawienie; nie stosować siły, szczegółową metodykę zatwierdzić z AAP. Odwodzenie przy zgięciu bioder i kolan. Dodatni którykolwiek Barlow/Ortolani, asymetria lub odwodzenie <60°. Asymetria fałdów i izolowane kliknięcie pomocnicze. U starszych niemowląt znaczenie ograniczenia odwodzenia rośnie; nie wymuszaj prób nieadekwatnych do wieku. Ujemny wynik nie wyklucza DDH.

**Plan roboczy:** nieprawidłowe badanie — szybka konsultacja ortopedyczna, bez czekania na 6. tydzień. Czynniki ryzyka przy badaniu ujemnym — selektywne obrazowanie ok. 6. tygodnia, wg wieku i dotychczasowych wyników. Propozycja MP dodatkowego RTG 4–6 mies. przy ułożeniu miednicowym — zweryfikować standard krajowy, AAOS i wiek. Nie automatyzować typów Grafa ani leczenia.

**EDM:** „Biodra: P […], L […], Barlow […], Ortolani […], odwodzenie […], [asymetria]. [Wywiad i USG]. Wynik przesiewu […]. [Plan].” Źródło B.3.1.

### TP05 — ryzyko niedosłuchu

**Wejścia:** wynik przesiewu noworodkowego osobno dla uszu, niebieska/żółta wklejka (nie utożsamiać koloru z konkretnym wynikiem obu uszu), wykonanie zaleconej diagnostyki, czynniki ryzyka (tak/nie/nie ustalono), opieka audiologiczna i wynik.

**MP-DRAFT — noworodek:** niedosłuch rodzinny, wady głowy/szyi, TORCH, wiek ciążowy <33 tyg., masa <1500 g, Apgar <4 po 1 min lub <6 po 5 min, transfuzja wymienna z powodu żółtaczki, ZOMR, intensywna terapia >7 dni, wentylacja >5 dni, ototoksyczność, zespoły wad. Progi i kompletność listy obowiązkowo zweryfikować z aktualnym programem/JCIH; nie zastępować ich automatycznie innymi kryteriami.

**MP-DRAFT — późny/nabyty:** rodzinny niedosłuch dziecięcy, zespoły genetyczne, trisomia 21, rozszczep, TORCH, wentylacja >7 dni w tabeli późnego ryzyka (rozbieżność z listą noworodkową); niepokój rodziców, zapalenie opon, uraz głowy/akustyczny, szumy, nadwrażliwość, ototoksyczność, choroby neurologiczne, metaboliczne, hormonalne, przedłużona wentylacja okołooperacyjna, nawracające ZUŚ/WZUŚ, ANN, przerost migdałków, wada wymowy, zaburzenia koordynacji. Termin kontroli co 6 mies. wg MP dla określonej grupy — wymaga weryfikacji i indywidualizacji. Dodatnie ryzyko nie jest diagnozą i nie znika przy ujemnym szeptem.

**EDM:** „Noworodkowy przesiew słuchu […]. Ocenione czynniki ryzyka […]. [Dotychczasowa diagnostyka, plan].” Źródła B.4.1/B.4.3.

### TP06 — reakcje słuchowe

**Metodyka MP-DRAFT:** u noworodka obserwacja odruchów i zmiany aktywności (nieswoiste); w pierwszych miesiącach reakcje na głos/dźwięk. U starszych niemowląt: ciche pomieszczenie, dziecko na kolanach opiekuna, uwagę zajmuje zabawka, źródło dźwięku spoza pola widzenia około 30 cm od ucha, obserwacja reakcji po każdej stronie. Nie używać nadmiernie głośnych bodźców. Nie kalibrować dB telefonem. Brak możliwości określenia progu lub wykluczenia jednostronnego niedosłuchu.

**Pola:** wiek, bodziec, strona, obserwacja, reakcja obecna/nieobecna/niejednoznaczna, warunki, wywiad o reagowaniu na głos/imię, lokalizowaniu dźwięku, wyniki TP05 i TP08. Głużenie nie dowodzi prawidłowego słuchu. W przypadku nieprawidłowości, niepokoju rodziców lub ryzyka — dalsza ocena audiologiczna, niezależnie od wyniku pozostałych prób.

**EDM:** „Reakcje słuchowe w badaniu orientacyjnym [opis, strona]. [Wiarygodność]. [Plan].” Źródła B.4.1–B.4.4.

### TP07 — szept

**MP-DRAFT:** 4 lata „Pokaż, co słyszysz” ok. 3 m, zerówka i VII SP „Powtórz, co słyszysz” min. 3 m, preferowane 5 m. Cisza, brak podglądania ust, oddzielne uszy, maskowanie drugiego ucha wg metodyki, szept na wydechu. Odroczenie rutynowego badania po niedawnej infekcji wg MP (ok. 2 tyg.) nie może opóźniać diagnostyki objawowej. Wiek i odległość muszą odpowiadać zestawowi.

**Pola:** zestaw/version, ucho, odległość, maskowanie, warunki, każda odpowiedź poprawna/błędna/nie oceniono, powtórzenie innym zestawem, współpraca. W repozytorium pozostawić slot na zweryfikowane i licencjonowane zestawy MP B.4-3, B.4-4, B.4-5. Nie generować losowych zamienników o nieznanej wartości diagnostycznej. Przykładowy demonstracyjny zestaw służy wyłącznie prezentacji UI.

**Reguły MP-DRAFT:** 4 lata 5 poleceń, wszystkie poprawne → ujemny, co najmniej 1 błąd → dodatni przy wiarygodnej próbie. Starsze: 6 lub 10 słów (zależnie od zestawu); komplet poprawnych → ujemny; błąd → inny zestaw; ≥2 błędy w obu zestawach → dodatni. Przypadek 1 błędu w obu lub niejednoznaczne zestawy → ocena lekarza. Nie pozwalać wybierać kolejnych zestawów aż do uzyskania ujemnego wyniku; zachować historię prób. Podobieństwo fonetyczne u młodszych wg MP — decyzja lekarza. Niespójności dokładnego algorytmu powtórzeń wymagają weryfikacji.

**EDM:** „Szept [metoda, odległość, zestaw]: P [n/N], L [n/N], [powtórzenia], wynik […]. [Plan].” Źródła B.4.5–B.4.6.

### TP08 — mowa

**REQ:** używać wspólnej bazy TP03, nie dublować oceny. Pola: rozumienie, ekspresja, orientacyjny zasób słów, budowanie wypowiedzi, artykulacja/płynność (ocena lekarza), komunikacja niewerbalna, regres, niepokój opiekuna, opieka logopedyczna, języki używane przez dziecko i kontekst wielojęzyczności, źródło informacji.

**MP-DRAFT B.4:** głużenie ok. 2 mies.; gaworzenie i reakcje na mowę ok. 6 mies.; sylaby/naśladowanie ok. 9 mies.; pierwsze słowa i proste polecenia ok. 12 mies.; w wieku 2 lat opis obejmuje min. 20 słów i wypowiedzi 2–3-wyrazowe. Nie traktować tego jako progu samodzielnie diagnozującego opóźnienie ani nie mieszać z innymi zestawami TP03. Nieprawidłowość mowy → przypomnienie o ocenie słuchu; regres → pilna ocena kliniczna.

**EDM:** „Rozumienie mowy […], ekspresja […], [konkretne ustalenia]. [Słuch, plan].”

### TP09 — Hirschberg

**MP-DRAFT:** od 6 tyg. do 5–6 lat w harmonogramie MP; latarka, fiksacja na źródle światła ok. 1 m, porównanie refleksów rogówkowych. Symetria jest wynikiem orientacyjnie ujemnym przy prawidłowej fiksacji. Refleks przesunięty skroniowo w oku zezującym sugeruje zez zbieżny, nosowo — rozbieżny. Brak fiksacji → niewiarygodny. Zez pozorny możliwy przy symetrycznych refleksach; wynik ujemny nie wyklucza małego zeza. Dodatni → konsultacja okulistyczna, pilność wg objawów (nowy zez, leukokoria, neurologiczne — pilna ocena).

**Pola:** OP/OL położenie refleksu (centralny, nosowy, skroniowy, pionowy, inny), symetria, fiksacja, uwagi. **EDM:** „Test Hirschberga: refleksy […], wynik […].” Źródło B.5.3.

### TP09a — czerwony refleks

**REQ:** dodatkowy moduł dla noworodków i kolejnych wizyt wg odpowiedniego standardu; bez automatycznego zalecenia mydriatyku. Oftalmoskop bezpośredni, przyciemnienie, porównanie refleksów obu źrenic (Brückner), oddzielna ocena każdego oka wg techniki. MP podaje 0,75–1 m i termin po 2 tyg.; zweryfikować wczesny przesiew i powtarzanie. Latarka nie może być traktowana jako równoważne narzędzie do oceny czerwonego refleksu. Zaznacz metodę i wiarygodność.

**Pola:** OP/OL refleks obecny, jednorodność, kolor, asymetria, leukokoria, brak refleksu, zacienienia. Nieprawidłowy czerwony refleks/leukokoria — pilna diagnostyka okulistyczna. **EDM:** „Czerwony refleks [metoda]: OP […], OL […], [symetria, plan].” Źródło B.5.2.

### TP10 — cover test

**MP-DRAFT:** od 6 mies. do 6 lat, pod warunkiem współpracy i fiksacji. Zasłonka bez ucisku, fiksacja do bliży 0,5–0,75 m lub do dali (optymalnie 5 m), obserwacja niezasłoniętego oka przy zasłanianiu drugiego, następnie oka odsłanianego. Ruch nastawczy ku nosowi sugeruje wyjściowe ustawienie rozbieżne, ku skroni — zbieżne, pionowy — odchylenie pionowe. Oddzielić cover-uncover od alternate cover; nie przypisywać heteroforii na podstawie samego kierunku bez kontekstu fazy próby. Brak fiksacji = niewiarygodny. Dodatni → konsultacja okulistyczna, pilność zależna od objawów.

**Pola:** bliż/dal, oko zasłaniane, oko obserwowane, faza, ruch, fiksacja, korekcja, współpraca. **EDM:** „Cover test [bliż/dal]: [wynik, strona, ruch], [plan].” Źródło B.5.3.

### TP11 — ostrość do dali

**MP-DRAFT:** fizyczne optotypy adekwatne do wieku, odległość wg tablicy 3/5 m, zasłonka, badanie monocularne, korekcja posiadana u dzieci noszących okulary. Zapisać konkretny rząd i kryterium zaliczenia właściwe dla użytej tablicy; MP opisuje wszystkie optotypy w rzędzie. Nie utożsamiać tablic Snellena, LEA i logMAR pod względem kryterium zaliczania.

**Wejścia:** OP/OL, sc/cc osobno, typ tablicy, odległość, zapis dziesiętny lub ułamek, liczba rozpoznanych znaków, wiarygodność, objawy osobno dla oka (mrużenie, ustawienie głowy, wysiłek), brak możliwości odczytu (bez arbitralnego przypisywania zera lub logMAR).

**Obliczenia:** V=d/D, logMAR=−log10(V) dla V>0; różnica między oczami = |logMAR(P)−logMAR(L)|; bez zaokrąglenia przed oceną. Nie obliczać logMAR dla LP/NLP/CF/HM bez zatwierdzonej metody.

**MP-DRAFT:** V<0,5 w którymkolwiek oku albo V=0,5 z objawami → dodatni wg MP. Nie uznawać V≥0,5 za gwarancję prawidłowości. TODO: wiekowe progi przesiewu (w tym przedszkolaki), asymetria międzyoczna (wcześniejsza propozycja ≥0,2 logMAR — do walidacji), okulary i kryteria skierowania. Do czasu walidacji tylko zapis wyniku i wskazanie oceny lekarza.

**EDM:** „V do dali ([tablica], [odległość], [sc/cc]): OP […], OL […]. [Wiarygodność, objawy, plan].” Źródło B.5.4.

### TP11b — ostrość do bliży

Fakultatywny moduł; fizyczna karta LEA lub inne narzędzie odpowiednie do wieku, odległość właściwa dla konkretnej karty (MP opisuje 40 cm). Osobno OP/OL, korekcja, zapis oryginalny i współpraca. Nie przeliczaj bez znajomości skali karty. TODO: pełna metodyka i progi B.5.5. **EDM:** „V do bliży [metoda, odległość, korekcja]: OP […], OL […].”

### TP12 — barwy

**MP-DRAFT:** III SP, fizyczne tablice Ishihary, odpowiednie oświetlenie dzienne, ok. 75 cm, odczyt zgodnie z instrukcją wydania. Lekarz może zapisać numer tablicy i poprawność, wersję książeczki oraz wiarygodność. MP opisuje tablice 1–13,16,17 i wyjątek nr 7 dla dodatniego wyniku po błędzie. Nie stosować tego klucza bez potwierdzenia konkretnego wydania i sposobu liczenia, w tym tablicy demonstracyjnej. Przy innym wydaniu tylko zapis wyniku według jego instrukcji. Nie odtwarzać tablic na ekranie. Typowe izolowane zaburzenie wrodzone — informacja i poradnictwo; podejrzenie nabytego zaburzenia lub inne objawy — diagnostyka okulistyczna. **EDM:** „Widzenie barw – [wydanie, tablice, wynik, ograniczenia, plan].” Źródło B.5.6.

### TP13 — skolioza

**MP-DRAFT:** badanie w naturalnej postawie, boso; ocena osi wyrostków kolczystych, pion od potylicy do szpary międzypośladkowej, test Adamsa (skłon, proste kolana, ocena garbu żebrowego/wału lędźwiowego). Dodatni: nieprostoliniowa oś, odchylenie pionu lub asymetria rotacyjna. Zapis barków, łopatek, talii, miednicy dodatkowo. Skoliometr fakultatywnie: ATR piersiowy/lędźwiowy w stopniach, kierunek, poziom; ATR ≠ Cobb. Nie przeliczaj. Progi ATR i pilność konsultacji TODO. Dodatni przesiew → ocena ortopedyczna wg MP. **EDM:** „Oś kręgosłupa […], pion […], Adams […], ATR […], wynik […].” Źródło B.3.3.

### TP14 — kifoza

**MP-DRAFT:** stojąc bokiem, pion od potylicy; przyleganie lub załamanie pionu na kifozie piersiowej — dodatni wg MP. Ocena kątowego uwypuklenia w skłonie, korektywności, bólu i sztywności dodatkowo; nie rozpoznawać automatycznie Scheuermanna. **EDM:** „Kifoza piersiowa [pion, korektywność, objawy, wynik].” Źródło B.3.4.

### TP15 — oś kończyn dolnych

**MP-DRAFT:** 4–6 lat. Koślawość: odległość między kostkami przyśrodkowymi przy zbliżonych kolanach; szpotawość: odległość między kłykciami przyśrodkowymi przy złączonych stopach. >5 cm w obu przypadkach jako próg MP, nie dla niemowląt. Pole `alignment=neutral/valgus/varus/asymmetric/uncertain`; neutralna oś bez konieczności wymuszania wpisania pomiaru, jeśli lekarz potwierdził badanie adekwatne. P/L asymetria, ból, narastanie deformacji, chód, wzrastanie. Ściągawka jakościowa: fizjologiczna szpotawość po urodzeniu → przejście ku osi neutralnej około 18 mies. → szczyt koślawości około 3 lat → zmniejszanie w kolejnych latach. Nie zamieniać w numeryczną krzywą normy. **EDM:** „Oś KD […], odległość [międzykostkowa/międzykłykciowa] […] cm, [symetria, wynik].” Źródło B.3.2.

### TP16 — pięty i stopy

**MP-DRAFT:** dziecko boso, widok od tyłu, pion wzdłuż podudzia, pomiar odchylenia osi pięty. MP: >1 cm przyśrodkowo lub bocznie — dodatni; zapisujemy stronę i kierunek pionu względem pięty, nie mylić z kierunkiem osi pięty. Zweryfikować dokładną metodykę i nazewnictwo przed aktywacją klasyfikatora. Fakultatywnie łuk stopy w obciążeniu/odciążeniu, wspięcie na palce, korektywność, ból, sprawność. Nie rozpoznawać patologicznego płaskostopia wyłącznie na podstawie wyglądu. **EDM:** „Pięty P […], L […]; wysklepienie […], korektywność […], [plan].” Źródło B.3.2.

### TP16a — chód (TODO)

Wskazania: utykanie, nieprawidłowy wzorzec, asymetria, ból, ograniczenie sprawności. Wstępny placeholder: obserwacja chodu, czas trwania, objawy towarzyszące, strona, uwagi lekarza. Nie dodawać algorytmu postępowania bez opracowania B.3.5; pilne objawy wymagają standardowej oceny klinicznej poza przesiewem.

### TP17 — dojrzewanie płciowe

**REQ:** niezależnie stadium M/B (piersi), G (narządy płciowe), P/PH (owłosienie łonowe) I–V; nie wyliczać średniego stadium. Wiek, objętość jąder P/L (orchidometr Pradera), owłosienie pachowe, początek dojrzewania, menarche i wiek, dynamika, tempo wzrastania TP01, uwagi. Intymność, zgoda, możliwość odmowy i nieocenienia. Brak danych z TP18 nie może generować wpisu „jądra w mosznie”.

**Ściągawka skrótowa D.8-1 MP-DRAFT:**

| Stadium | M | G | P |
|---|---|---|---|
| I | przedpokwitaniowe | przedpokwitaniowe | brak |
| II | pączek piersiowy | powiększenie jąder i moszny | pojedyncze słabo pigmentowane włosy |
| III | dalsze powiększenie piersi | rozwój prącia i moszny | ciemniejsze, grubsze włosy |
| IV | wtórne uwypuklenie otoczki | dalszy rozwój prącia i moszny | typ dorosły bez ud |
| V | dojrzały kształt | dojrzały kształt | typ dorosły, obejmuje uda |

Objętości jąder w tabeli MP: I <4 ml, II 4–9, III 10–14, IV 15–20, V jak u dorosłych. Wiek i tempo wzrastania z D.8-1 do wprowadzenia po sprawdzeniu; nie uznawać 0 cm/rok w stadium V za obligatoryjne. Nie przypisywać stadium G wyłącznie z objętości.

**EXT-DRAFT:** początek rozwoju piersi <8 lat / gonadarche <9 lat; brak rozwoju piersi w wieku ≥13 lat lub objętości jąder ≥4 ml w wieku ≥14 lat → podejrzenie opóźnienia; brak menarche w wieku ≥15 lat lub ponad 3 lata od thelarche (dodatkowy próg do weryfikacji); regres/zahamowanie lub szybka progresja → ocena. Izolowane owłosienie nie oznacza gonadarche. Nie bezwarunkowo kierować każde M2 u dziewczynki <8 lat: dynamika, wiek, wzrastanie i objawy neurologiczne wpływają na pilność. Wcześniejsza dyskusja o Endocrine Society 2026 — wymaga ponownego audytu aktualnego tekstu przed kodowaniem terminów kontroli. Nie wpisywać prawidłowości rozwoju wyłącznie z braku alertów.

**EDM:** „Tanner [M/G], P […], objętość jąder P/L […] ml, [owłosienie pachowe], [menarche], tempo wzrastania […]. [Ocena lekarza, plan].” Źródło D.8.

### TP18 — wnętrostwo

**Wejścia:** lokalizacja prawego i lewego jądra (moszna, retrakcyjne, niezstąpione palpacyjne, niepalpacyjne, ektopowe, nie oceniono), wcześniejsza lokalizacja osobno dla stron, możliwość sprowadzenia bez napięcia i pozostawania, wygląd moszny, objawy/wady towarzyszące, wiek skorygowany, operacje, konsultacje. Badanie w cieple, spokojnie, z poszanowaniem intymności. Jądro retrakcyjne daje się sprowadzić bez napięcia i pozostaje przejściowo w mosznie, nie utożsamiać z niezstąpionym. Niepalpacyjne nie oznacza nieobecne.

**EAU EXT-DRAFT (źródło sprawdzone 6.12.2026):** po 6 mies. wieku skorygowanego mała szansa samoistnego zstąpienia; leczenie operacyjne preferowane 6–12 mies., najpóźniej 18 mies.; skierować odpowiednio wcześnie. Retrakcyjne — okresowe kontrole do pokwitania. Wtórne wstępowanie — konsultacja. Obustronnie niepalpacyjne u noworodka i podejrzenie DSD — pilna ocena specjalistyczna/endokrynologiczna. Nie zlecać rutynowo USG lokalizacyjnego przed skierowaniem. Nie opóźniać skierowania przez brak badań obrazowych. TODO: zweryfikować opis MP w konkretnych bilansach oraz lokalną ścieżkę organizacyjną.

**EDM:** „Jądro P […], L […]. [Dane z wywiadu, inne ustalenia]. [Plan].”

### TP19 — uzębienie i profilaktyka próchnicy

**Wejścia:** pierwszy ząb, liczba zębów, uzębienie mleczne/mieszane/stałe, widoczne ubytki i podejrzane zmiany, płytka, dziąsła, błona śluzowa, zgryz, objawy, ostatni stomatolog, higiena, pasta i fluor, dieta, ryzyko próchnicy oceniane przez lekarza. Checklista nie jest punktową skalą ryzyka.

**Ściągawka MP-DRAFT D.7-1/2:** mleczne siekacze przyśrodkowe 6–8 mies., boczne 8–12, pierwsze trzonowce 12–16, kły 16–20, drugie trzonowce 20–30. Stałe: siekacze przyśrodkowe 6–8 lat, boczne 7–9, kły 9–12, przedtrzonowce 10–12, I trzonowce 6–7, II 11–13, III 17–25. Orientacyjne, nie osobne normy żuchwy/szczęki; brak początku wyrzynania mlecznych po 12 mies. lub stałych po 8 latach — do oceny według MP. Nie traktować jako rozpoznania.

**Profilaktyka:** rozbieżność MP D.7-4 (1000 ppm do 10 lat, 1500 ppm >10 lat, ilości zależne od wieku) vs wcześniejsza propozycja aktualizacji polskiej (1000 ppm od pierwszego zęba do 3 lat ilość ziarnka ryżu, 3–6 lat ziarnko grochu, ≥6 lat 1450 ppm 1–2 cm). Nie aktywować automatycznej generacji stężenia i ilości bez weryfikacji aktualnych rekomendacji, szczególnie granicy 2/3 lat. Pasta 5000 ppm tylko wg indywidualnego zalecenia specjalisty i wskazań produktu. Szczotkowanie 2×/dobę z pomocą/nadzorem opiekuna zależnie od sprawności, ograniczenie cukrów/słodkich napojów, regularna opieka stomatologiczna. Nie mylić profilaktyki z leczeniem.

**EDM:** „Jama ustna: [uzębienie, higiena, widoczne zmiany, dziąsła, zgryz]. [Plan].” Osobny edytowalny tekst zaleceń dla rodzica. Źródła D.7.1/2.

### TP20 — lipidogram i FH

**Podstawa do sprawdzenia w audycie prawnym:** nowelizacja MZ z 30.04.2025, Dz.U. 2025 poz. 584, bilans na etapie obowiązkowego rocznego przygotowania przedszkolnego. Uwzględnić TC, LDL-C, HDL-C, TG i nie-HDL-C. Zweryfikować brzmienie i datę wejścia w życie oraz ewentualne późniejsze zmiany.

**Wejścia:** wiek, jednostki, data badania, na czczo / nie / nie ustalono, TC/LDL/HDL/TG, LDL metodą laboratorium, poprzedni lipidogram z datą, leczenie, BMI/centyl, rodzinny wariant patogenny (tak/nie/nieznany), zdarzenia wieńcowe u rodziców/dziadków z wiekiem/płcią, podwyższony TC/LDL rodzica, FH w rodzinie, objawy i wtórne przyczyny. Nie utożsamiać ogólnego wywiadu rodzinnego z konkretnym kryterium EAS.

**Obliczenia:** nie-HDL = TC−HDL; waliduj TC≥HDL i zgodność frakcji z tolerancją pomiarową. Preferuj laboratoryjne LDL; opcjonalny kalkulator Friedewalda (mg/dl: TC−HDL−TG/5) wyłączony domyślnie, do walidacji warunków stosowalności; nie stosować przy TG≥400 mg/dl, wynik ujemny nieważny. Nie klasyfikować niespójnych wyników. Konwersja mmol/l dla cholesterolu ×38,67, dla TG ×88,57; nie zaokrąglać przed porównaniem; w EAS wybrać jedną jednostkę źródłową i zatwierdzić granice rozbieżne z zaokrąglonymi odpowiednikami.

**Ogólne progi pediatryczne (EXT-DRAFT, mg/dl, do potwierdzenia źródła i warunków na czczo):**

| Parametr | Pożądane | Graniczne | Nieprawidłowe |
|---|---|---|---|
| TC | <170 | 170–199 | ≥200 |
| LDL | <110 | 110–129 | ≥130 |
| nie-HDL | <120 | 120–144 | ≥145 |
| HDL | >45 | 40–45 | <40 |
| TG 0–9 lat | <75 | 75–99 | ≥100 |
| TG 10–19 lat | <90 | 90–129 | ≥130 |

Granice zapisać jako nierówności, np. 170≤TC<200, a nie zakresy liczb całkowitych z lukami. Nie interpretować TG na czczo bez odpowiedniego kontekstu.

**EAS 2026 (sprawdzony podczas konsolidacji, nadal do zatwierdzenia klinicznego):** diagnostyka u specjalisty doświadczonego w FH: rodzinny patogenny wariant u rodzica niezależnie od LDL dziecka; LDL >175 mg/dl w przesiewie powszechnym/przygodnym; LDL >135 mg/dl przy przedwczesnym zdarzeniu wieńcowym u rodzica/dziadka (mężczyzna <55, kobieta <60 lat) i/lub podwyższonym TC/LDL rodzica. Przesiew selektywny wskazany także z powodu wymienionego wywiadu, niezależnie od aktualnego wyniku. LDL nieleczone >400 mg/dl lub inne dane sugerujące HoFH — szybka diagnostyka. Nie rozpoznawać FH automatycznie. Publikacja EAS ma korektę z 14.11.2026; jej treść do sprawdzenia przed finalizacją. Oddzielnie wysokie TG (wcześniejsza propozycja alertu ≥500 mg/dl; próg i pilność wymagają walidacji).

**PTL 2025 EXT-DRAFT:** odrębna ścieżka organizacyjna POZ, z propozycją powtórzenia lipidogramu po 4 tyg. po interwencji dietetycznej dla określonych zakresów LDL. Granica 150 mg/dl i dokładne warunki skierowania do odczytu z oryginalnego algorytmu; nie przenosić tabeli z rozmowy jako gotowego drzewa decyzji. Nie mieszać z EAS w jedną regułę. Wtórne przyczyny: tarczyca, nerki, wątroba, cukrzyca, otyłość, leki. Bez automatycznej kwalifikacji do leczenia farmakologicznego.

**EDM:** „Lipidogram [data, na czczo]: TC […], LDL-C […], HDL-C […], TG […], nie-HDL-C […] [jednostki]. [Wywiad rodzinny]. [Ocena wg standardu, plan lekarza].”

## 4. Wspólny silnik norm i reguł

REQ: pakiety norm z metadanymi `referenceId`, wersja, zakres wieku i jednostka osi wieku, płeć, parametr, jednostka, typ modelu, dozwolona interpolacja, pozycja pomiaru, polityka wieku skorygowanego, źródło, licencja, suma kontrolna i status zatwierdzenia. Implementacja nie może używać losowych lub przybliżonych współczynników w trybie klinicznym.

Dla modelu LMS (tylko gdy źródło rzeczywiście stosuje LMS): z = ((X/M)^L−1)/(L*S) dla L≠0; przy L=0: ln(X/M)/S. Centyl = 100×Φ(z). Wartości odwrotne: X=M(1+L*S*z)^(1/L), dla L=0 X=M exp(S*z). Sprawdzać dziedzinę, S>0, M>0, reguły skrajnych wartości, interpolację oraz odrębne metody WHO tam, gdzie wymagane. Nie używać LMS dla modelu regresji ciśnienia z uwzględnieniem wysokości, dopóki model nie został odczytany i przetestowany. Dokładność liczb i progi przechowywać przed zaokrągleniem wyświetlania. Wykresy centylowe wyłącznie na podstawie zatwierdzonych danych. Przykład z publikacji (12-letni chłopiec 162,7 cm, 120/65 mmHg, około 82./58. centyla według wcześniejszego odczytu) odtworzyć po weryfikacji oryginalnego przykładu.

## 5. Generator EDM i walidacja UX

- Generowanie deterministyczne, w języku polskim, bez danych domyślnych i bez dopowiadania niebadanych obszarów. Nie używać LLM do generowania ustaleń klinicznych.
- Podgląd edytowalny; zachować rozróżnienie między danymi z formularza i ręcznym tekstem lekarza. Osobny przycisk kopiowania zaleceń dla rodzica i opisu badania.
- W tekście wynikają z rzeczywistych danych: strona, metoda, jednostka, normy, ograniczenia, wynik przesiewu, ocena lekarza, wybrane działania. Nie wpisywać „zalecono” dla niewybranej sugestii. Nie dodawać całych list nieocenionych objawów do EDM bez potrzeby; podać istotne ograniczenia.
- Zmiana trybu demonstracyjnego/klinicznego, wieku lub danych referencyjnych powoduje ponowną ocenę. Nie kopiować wyników demonstracyjnych jako dokumentacji pacjenta. Oznaczenie demo musi być widoczne również w skopiowanym tekście.
- Wszystkie ilustracje z opisem alternatywnym i napisem „schemat poglądowy – nie do pomiaru”. Unikać zdjęć pacjentów; nie zapisywać fotografii narządów płciowych. Skala Tannera jako tekst/tabela lub zatwierdzone schematy anatomiczne z legalnego źródła.

## 6. Minimalne przypadki akceptacyjne

Poniższe przypadki sprawdzają logikę projektu. Oczekiwane klasy kliniczne dotyczą konkretnych **roboczych** reguł, nie zatwierdzają ich merytorycznie. Testy z zakresu klinicznego włączane dopiero po akceptacji właściwego pakietu reguł.

| ID | Przypadek | Oczekiwane zachowanie |
|---|---|---|
| G01 | Nowa wizyta | Puste pola, brak domyślnie ujemnych wyników |
| G02 | Brak płci/wieku niezbędnych do normy | Brak centyla, komunikat o brakujących danych |
| G03 | Nieocenione próby, brak zaznaczonych nieprawidłowości | Niekompletny, nie ujemny |
| G04 | Zmiana wieku lub metody badania | Unieważnienie zależnego potwierdzenia i przeliczenie |
| G05 | Tryb kliniczny z regułą draft | Brak automatycznej klasyfikacji/zalecenia; jawna blokada |
| G06 | Wpis z przecinkiem, puste pole, tekst nienumeryczny | Poprawny parsing przecinka; brak konwersji pustego do 0; walidacja |
| G07 | Dodatni test A, ujemny B | Alert A pozostaje |
| G08 | Sugestia konsultacji niezatwierdzona | EDM nie stwierdza „zalecono konsultację” |
| G09 | Zakończenie sesji | Usunięcie stanu klinicznego, brak danych w localStorage/telemetrii |
| TP01-1 | 20 kg, 110 cm | BMI 16,5289256…; prezentacja np. 16,5 |
| TP01-2 | Wiek poza zakresem normy | Brak ekstrapolacji |
| TP02-1 | II:128/78, III:130/76 | Średnia 129/77 |
| TP02-2 | Metody/kończyny różne | Nie tworzyć wspólnej średniej |
| TP02-3 | Dokładnie 99.c.+5 | Granica do rozstrzygnięcia; brak aktywnej klasy klinicznej |
| TP03-1 | Umiejętność wzrokowa nieadekwatna do niepełnosprawności | Nie klasyfikować jako nieobecną umiejętność poznawczą |
| TP03-2 | Regres, reszta bez odchyleń | Alert regresu niezależny od listy umiejętności |
| TP04-1 | Barlow dodatni po jednej stronie, reszta nieoceniona | Nieprawidłowość sygnalizowana, badanie niepełne |
| TP04-2 | Badanie ujemne, ułożenie miednicowe | Czynnik ryzyka pozostaje |
| TP05-1 | Wszystkie ryzyka nieustalone | Nie można wpisać „bez czynników ryzyka” |
| TP06-1 | Reakcja na dźwięk po obu stronach | Nie wnioskować o prawidłowych progach słuchu |
| TP07-1 | Zestaw 6 słów: 1 błąd; drugi: 1 błąd | Niejednoznaczny wg roboczego algorytmu, nie ujemny |
| TP07-2 | 4 lata, 4/5 poprawnych przy wiarygodnej próbie | Dodatni wg MP-DRAFT |
| TP08-1 | Nieprawidłowa mowa i prawidłowy przesiew noworodkowy | Przypomnienie o ocenie słuchu |
| TP09-1 | Symetryczne refleksy, brak fiksacji | Niewiarygodny, nie ujemny |
| TP09a-1 | Zapis leukokorii | Wyraźne wskazanie pilnej oceny, bez rozpoznania przyczyny |
| TP10-1 | Ruch oka przy zasłanianiu i przy odsłanianiu | Oddzielne wyniki z oznaczeniem fazy |
| TP11-1 | 5/10 | V=0,5; logMAR≈0,3010 |
| TP11-2 | V P=1,0; L=0,5 | Różnica logMAR≈0,3010; nie wykluczać niedowidzenia |
| TP11-3 | Brak odczytu / NLP | Nie przypisać arbitralnie V=0 lub logMAR |
| TP12-1 | Nieznane wydanie Ishihary | Brak zastosowania klucza MP |
| TP13-1 | ATR 7° | Zapisać ATR; nie wyliczać Cobba |
| TP14-1 | Nieoceniona relacja pionu do kifozy | Brak ujemnego wyniku |
| TP15-1 | 4–6 lat, odległość 5 cm vs 5,1 cm | Próg MP-DRAFT >5; nie stosować do 18 mies. |
| TP16-1 | Odchylenie 1 cm vs 1,1 cm | Próg MP-DRAFT >1; zapisać stronę i kierunek |
| TP17-1 | M1, P3 | Zachować rozbieżność; nie uśredniać stadiów |
| TP17-2 | Nieocenione jądra | Brak domyślnej objętości i lokalizacji |
| TP18-1 | Obustronnie niepalpacyjne jądra noworodka | Alert pilnej diagnostyki, nie czekać do 6 mies. |
| TP19-1 | Pierwszy ząb nie wyrżnął się | Nie generować zaleceń szczotkowania istniejących zębów |
| TP20-1 | TC 230, HDL 50 | Nie-HDL 180 mg/dl |
| TP20-2 | HDL>TC | Blokada interpretacji |
| TP20-3 | TG≥400 | Blokada Friedewalda |
| TP20-4 | LDL=175 vs 175,1 mg/dl bez wywiadu | W modelu progów mg/dl EAS-DRAFT >175; walidacja konwersji mmol/l |
| TP20-5 | Rodzinny wariant patogenny, LDL pożądane | Wskazanie diagnostyki kaskadowej niezależnie od LDL |
| TP20-6 | LDL≤135, wywiad przedwczesnej ASCVD | Nie pomijać przesiewu selektywnego |

## 7. Rejestr źródeł i audyt

Źródła prywatne MP — wskazania do oryginałów z rozmowy, nie publiczne linki do artykułów. W tym dokumencie nie dokonano ponownego pełnego odczytu wszystkich zrzutów. Należy zweryfikować dokładne numery tabel, autorów, daty i wartości przed zmianą statusu reguł. W repozytorium produkcyjnym nie umieszczaj prywatnych URL bez uzgodnienia z właścicielem.

| Źródło | Odsyłacz / plik |
|---|---|
| MP — cały folder materiałów | https://drive.google.com/drive/folders/1iu-YVFK1eh7iXDIRmQXuXAZc8AaDHn3w |
| B.2.7 i B.2.8 | https://drive.google.com/file/d/1XWZ9IPNV_qNe_pd5w-wrBuvRDNrDqRsN/view ; https://drive.google.com/file/d/1Z93IKuo_ZJ0jA9_M9AdURTeWgtATDOka/view |
| B.3.1 DDH | https://drive.google.com/file/d/1VGs5RZ7SkuknFypBLQaWAZVl0EYhw_AK/view |
| B.3.2 kończyny i stopy | https://drive.google.com/file/d/1YX4IrhqKEAIXaW95faFgLlKPKelesnqu/view |
| B.3.3 skolioza | https://drive.google.com/file/d/1I936lNSbVjsnAPOe7rV0ChKPsmcf3vlu/view |
| B.3.4 kifoza | https://drive.google.com/file/d/174cw2Ck5CftW-ylGGliwItcOUZ8Rfb72/view |
| B.3.5 chód | https://drive.google.com/file/d/1UIpxsYe1ckkDVmxAqveMERwHVRsVKtgm/view |
| B.4.1 słuch noworodka | https://drive.google.com/file/d/1zOv3HGcUmSAJimZTSb-lpicAYQyYE08D/view |
| B.4.2 słuch młodszych niemowląt | https://drive.google.com/file/d/1BCIOmYgg5MO8iqt3gXFJv3f7O1F3m3TO/view |
| B.4.3 reakcje i ryzyko | https://drive.google.com/file/d/1tA4-TLplUT8faxmuH5Nf1ixf2xL-AlNY/view |
| B.4.4 dwulatki | https://drive.google.com/file/d/1_-wBq-6rsu3ovWyltyLUyuFmRpCvozF8/view |
| B.4.5 czterolatki | https://drive.google.com/file/d/1qG0cUQRkQ-tlYcSqpoehUR-m4FmzvvOV/view |
| B.4.6 starsze dzieci | https://drive.google.com/file/d/1pDWy2LOmEAoXFOsfRNeddFDDAoz3cEpy/view |
| B.5.2 czerwony refleks | https://drive.google.com/file/d/1XxQfyiM-5zIPfu2EBUM_CwU0QgZgX8s6/view |
| B.5.3 zez | https://drive.google.com/file/d/1tZ7BmF-YsEk6Yq4mnfvAKpIAx6z6ypGc/view |
| B.5.4 dal | https://drive.google.com/file/d/1Fa1kMHaCd0gPsJTeOeovxiYLYR3oDavz/view |
| B.5.5 bliż | https://drive.google.com/file/d/1p83vFkWDKfX7WBKtAWfK0OP0FeUR7CJ8/view |
| B.5.6 barwy | https://drive.google.com/file/d/1qcBtviUX9SWqAuI_htq4OLLDwlBT1PVB/view |
| B.6 ciśnienie | https://drive.google.com/file/d/1gSS9Qsk6tUnLINrVDqtIf1_OmpS10TLs/view ; https://drive.google.com/file/d/1zNCX36kIdtB8RWPr0R5LzLgKI02ZYqa5/view ; https://drive.google.com/file/d/1wkdSAlrLltLZ4yJf2v3ZT0gLVyOluD3u/view |
| D.4.2 kamienie milowe | https://drive.google.com/file/d/1VYA5etaK5PJD2Uv6UKMFZCh6gmqjJoC6/view |
| D.7.1/2 uzębienie | https://drive.google.com/file/d/1kv46CdzPyfD6bhl007kqUiWzy0LLuFUu/view ; https://drive.google.com/file/d/1hcN5wvKpFUoplvts18wjtnCUaVJHtk3-/view |
| D.8 Tanner | https://drive.google.com/file/d/1mc0S8szt9mLQvtiU6-UhpkMDarl4nnf3/view |
| Bilanse C | https://drive.google.com/drive/folders/1ogRq-H7HhCBCks2U7q758Kh5AbA4c7DI |
| Normy antropometryczne i CT | `Standardy medyczne - Siatki Centylowe 2018.pdf` (załącznik projektu, nie dołączono do MD) |
| Rozporządzenie POZ, tekst 2023 | `D20231427.pdf` (załącznik projektu) |

### Źródła zewnętrzne

- ELI: https://eli.gov.pl/eli/DU/2025/584/ogl/pol — metryka nowelizacji sprawdzona 6.12.2026: akt obowiązujący, wejście w życie 5.05.2025. Pełny audyt brzmienia załącznika i późniejszych zmian pozostaje otwarty.
- EAU Paediatric Urology, undescended testes: https://uroweb.org/guidelines/paediatric-urology/chapter/management-of-undescended-testes — sprawdzono przy konsolidacji.
- EAS 2026: https://doi.org/10.1093/eurheartj/ehag382 ; https://eas-society.org/publications/consensus/familial-hypercholesterolaemia-in-children-and-adolescents/diagnosis-of-fh/ — progi sprawdzono przy konsolidacji. Korekta https://doi.org/10.1093/eurheartj/ehag759 nie była dostępna do odczytu w tym kroku; obowiązkowo zweryfikować.
- PTL 2025: https://ptlipid.pl/algorytm-postepowania-u-dzieci-i-mlodziezy-z-zaburzeniami-lipidowymi/ — do ponownego odczytu pełnego algorytmu.
- CDC: https://www.cdc.gov/act-early/milestones/index.html — źródło pomocnicze, nie zastępuje przyjętych tabel MP.
- TODO pozyskać pełne, aktualne i jednoznaczne źródła: PTNT/PTK i ESH (CT); AAP/AAOS (DDH); JCIH i polski program przesiewu słuchu; zalecenia okulistyczne i instrukcje sprzętu; rekomendacje ortopedyczne; Endocrine Society i normy dojrzewania; polskie zalecenia stomatologiczne; ogólne pediatryczne normy lipidogramu. Wcześniejsze cytowania czatu bez trwałego URL nie są wystarczające do zatwierdzenia reguł.

## 8. Kolejność wdrażania

1. Repozytorium, typy, stan wizyty, walidacja wejść, mechanizm statusu reguł, generator EDM, testy prywatności.
2. Formularze wszystkich modułów z pustymi danymi, tryb demo, menu ściągawek, nawigacja między testami, brak automatycznych wyników klinicznych.
3. Wersjonowane dane referencyjne i testy matematyczne TP01/02; pełne tabele TP03 i zestawy TP07 po uzgodnieniu licencji.
4. Audyt harmonogramu prawnego i rozdzielenie roli pielęgniarki oraz lekarza. Powiązanie z wiekiem bilansowym.
5. Walidacja medyczna każdego modułu przez lekarza, w tym przypadki graniczne i postępowanie; wpis zatwierdzającego, źródło i data. Nie aktywować wszystkich reguł zbiorczo.
6. Testy interfejsu na telefonie/tablecie/komputerze, dostępność, bezpieczeństwo, analiza kwalifikacji regulacyjnej oprogramowania przed udostępnieniem do zastosowań klinicznych.

### Definicja ukończenia prototypu

20 podstawowych formularzy + 2 dodatkowe (TP09a/TP11b), placeholder TP16a, spójne stany, poprawne jednostki, kopiowanie tekstu, źródła i oznaczenia draft, testy funkcjonalne. **Nie oznacza gotowości do użycia w praktyce klinicznej.** Gotowość kliniczna wymaga dodatkowo pełnej weryfikacji danych i algorytmów, akceptacji medycznej, analizy prywatności i regulacyjnej oraz testów bezpieczeństwa. 
