# Architektura

- `src/app` zawiera punkt wejścia, trasy React Router, wspólny nagłówek, nawigację i motyw. Rejestr w `src/modules/registry.ts` zasila trasy, pasek nawigacji i kafelki.
- `src/modules` zawiera niezależne komponenty stron. Bilans ma pojemniki na nawigację wizyty, przewijany formularz i podgląd dokumentacji.
- `src/core/visit.ts` definiuje model wizyty i magazyn Zustand. Moduły czytają dane wspólne przez selektory, a dane robocze i sekcje dokumentacji zapisują pod swoim identyfikatorem.
- `src/core/documentation.ts` składa tekst z przekazanych sekcji. `src/components` zawiera wspólne elementy UI i podgląd z kopiowaniem na żądanie.
- `src/data` jest przeznaczony na zatwierdzone źródła wiedzy i dane referencyjne dostarczane oddzielnie.
- `tests` zawiera testy interakcji interfejsu i stanu sesji.

Stan wizyty istnieje tylko w pamięci karty. Odświeżenie strony go usuwa. Polecenie „Nowa wizyta” po potwierdzeniu zastępuje cały stan i ustawia bieżącą lokalną datę. Skopiowany na żądanie tekst może pozostać w schowku systemowym niezależnie od sesji.
