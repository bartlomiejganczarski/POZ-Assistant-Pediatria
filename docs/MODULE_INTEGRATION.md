# Integracja modułu

1. Rozwijaj komponent strony w jego katalogu w `src/modules`. Dla nowego modułu dodaj identyfikator w `ModuleId` i wpis w rejestrze z nazwą, ikoną i komponentem strony.
2. Pobieraj dane wspólne przez selektory `useVisit`. Aktualizuj dane wspólne akcją `updateDetails`. Przy aktualizacji pojedynczego pomiaru zachowaj pozostałe pomiary przez scalenie z dotychczasowym obiektem.
3. Zapisuj dane robocze przez `setModuleData` pod własnym identyfikatorem. Dane robocze mają typ `unknown`; zweryfikuj ich kształt przy odczycie w komponencie. Dane potrzebne innym modułom dodawaj do wspólnego modelu.
4. Przekazuj przez `setDocumentation` kompletną listę sekcji danego modułu, każdą z identyfikatorem, tytułem i tekstem. Pusta lista usuwa tekst modułu z podglądu. Tekst o wykonanych czynnościach dodawaj po potwierdzeniu przez lekarza.
5. Używaj wspólnych komponentów z `src/components`. Dodaj testy zachowania modułu i aktualizuj dokumentację stanu projektu.
