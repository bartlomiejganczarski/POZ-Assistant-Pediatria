# Zasady pracy nad POZ Assistant Pediatria

- Szczegółowe specyfikacje medyczne dostarczane przez właściciela projektu są nadrzędnym źródłem wymagań funkcjonalnych. Przy niejasności uzyskaj doprecyzowanie od właściciela.
- Codex nie może samodzielnie wymyślać norm medycznych, schematów szczepień, progów klinicznych ani treści szablonów badań.
- Dane pacjenta mogą przebywać wyłącznie w pamięci bieżącej sesji. Zakaz zapisu do pamięci trwałej, plików i logów oraz przekazywania do usług zewnętrznych. Bez telemetrii.
- Sekcje dokumentacji o wykonaniu czynności wymagają potwierdzenia lekarza.
- Utrzymuj izolację modułów. Wspólny stan i interfejsy umieszczaj w `src/core`, współdzielone komponenty w `src/components`, a zatwierdzone dane referencyjne w `src/data`.
- Kod interfejsu ma używać polskich etykiet. Po zmianach uruchom `npm run typecheck`, `npm test` oraz `npm run build`.
