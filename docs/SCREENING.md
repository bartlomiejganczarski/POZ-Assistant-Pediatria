# Testy przesiewowe — MVP

Moduł jest dostępny na istniejącej trasie `#/screening`. Katalog obejmuje TP01–TP20 oraz TP09a i TP11b. TP16a jest pozycją planowaną. Wybierz kategorię, wyszukaj test albo skorzystaj z pomocniczej matrycy etapów wizyt z TP spec v0.1. Matryca nie jest potwierdzonym harmonogramem badań obowiązkowych.

W trybie pojedynczym otwórz test z katalogu. W trybie zestawu możesz zaznaczyć badania ręcznie lub dodać proponowaną grupę dla wybranego etapu. Dane testów są zachowywane w pamięci nawigowanej aplikacji. Wspólny kontekst obejmuje wiek w dniach, ręcznie ustalony wiek skorygowany, płeć referencyjną, wiek ciążowy, pomiary i wywiad. Moduł nie przechowuje daty urodzenia. Zmiana kontekstu wycofuje potwierdzenia, pozostawiając pomiary do ponownego sprawdzenia. Rozpoczęcie nowej wizyty po potwierdzeniu usuwa cały poprzedni kontekst, pomiary i dokumentację z pamięci aplikacji.

Po wprowadzeniu ustaleń wybierz stan wyniku i potwierdź tekst EDM. Możesz edytować i skopiować pojedynczy opis lub opis zbiorczy. Zmiana ustaleń wycofuje potwierdzenie i usuwa wcześniejszą ręczną wersję tekstu tego testu. Tekst zbiorczy obejmuje potwierdzone badania bieżącego kontekstu. Zmiana zawartości zbiorczej resetuje ręczne poprawki tekstu zbiorczego. Tekst skopiowany do schowka systemowego może pozostać tam po zamknięciu wizyty. TP19 ma osobne pole i przycisk dla ręcznie zatwierdzonych zaleceń dla rodzica.

## Kod

- `src/modules/screening/catalog.ts` zawiera identyfikatory, metadane, definicje pól, pomocniczą matrycę i skróty instrukcji.
- `session.ts` używa istniejącego stanu wizyty Zustand. `ScreeningTest` może być osadzony w przyszłym formularzu wizyty bilansowej.
- `calculations.ts` wykonuje wyłącznie obliczenia matematyczne, niezależnie od interfejsu. `report.ts` odpowiada za walidację, tekst i ograniczenia.
- `references.ts` deklaruje typowany port dla przyszłych norm i oddzielne metadane PTL i EAS. Żaden silnik centylowy nie jest podłączony.
- `materials.ts` zawiera poglądowe przykłady i noty robocze z przekazanej specyfikacji. Interfejs oznacza status materiałów i wskazuje źródła wymagające weryfikacji.

## Otwarte zagadnienia

- Nie zatwierdzono żadnego automatycznego klasyfikatora ani zaleceń, nawet w oddzielnym trybie demonstracyjnym. Obliczenia i ręczne dokumentowanie pozostają dostępne. Specyfikacja zawiera kliniczne przypadki akceptacyjne, których oczekiwane klasy zależą od zatwierdzenia reguł.
- Wymagają uzupełnienia i weryfikacji pełne bazy AAP/CDC i kanadyjska, kompletna tabela reakcji słuchowych, licencjonowane zestawy szeptu, wydaniowe klucze testu barw, szczegółowe materiały Tannera i uzębienia, normy oraz protokoły CT. Zestaw szeptu można zarejestrować pod własnym identyfikatorem i zapisać przebieg każdej próby. Przykładowe kamienie milowe mają wyłącznie charakter poglądowy.
- Wiek wejściowy jest ręczny; wiek ciążowy i skorygowany zapisuje się niezależnie. System nie wylicza wieku skorygowanego ani nie dobiera automatycznie reguł na podstawie wieku. Filtrowanie korzysta z jawnie wybranego etapu.
- Dalszego zatwierdzenia wymagają metodyka i zakres wiekowy prób, progi i pilność konsultacji, normy dla TP01/TP02, reguły PTL i EAS oraz profilaktyka fluorowa. Porównanie lipidogramów wymaga tych samych jednostek. Nie-HDL-C jest obliczane arytmetycznie. Wzór Friedewalda nie jest aktywny.
- MVP nie obejmuje cyfrowych imitacji sprzętu diagnostycznego, automatycznego rozpoznania, skierowania ani zapisu do systemu EDM. Udostępnione materiały poglądowe nie zawierają tablic diagnostycznych.
