# POZ Assistant Pediatria

Polskojęzyczna aplikacja bazowa dla poradni dzieci zdrowych. Zawiera nawigację, sześć stron modułów, stan bieżącej wizyty i wspólny podgląd dokumentacji.

**Wersja deweloperska v0.1.0. Nie do zastosowania klinicznego.**

## GitHub Pages

1. W repozytorium na GitHubie otwórz **Settings → Pages** i pod **Build and deployment → Source** wybierz **GitHub Actions**.
2. Prześlij zmiany na gałąź `main`. Workflow **Deploy to GitHub Pages** instaluje zależności, sprawdza typy, uruchamia testy, buduje aplikację i publikuje `dist/`. Jeśli zmiany są już na `main`, uruchom workflow w **Actions → Deploy to GitHub Pages → Run workflow**, wybierając `main`.
3. Po udanym wdrożeniu otwórz adres wskazany w **Settings → Pages**. Domyślny adres projektu to [bartlomiejganczarski.github.io/POZ-Assistant-Pediatria/](https://bartlomiejganczarski.github.io/POZ-Assistant-Pediatria/). Do otwarcia aplikacji wystarcza przeglądarka.

Trasy są zapisywane po znaku `#`, np. `/POZ-Assistant-Pediatria/#/balances`, dzięki czemu odświeżenie modułu działa na statycznym hostingu.

## Uruchomienie lokalne

Wymagany jest Node.js 24 LTS (wersja wskazana w `.nvmrc`). Polecenia wykonaj w katalogu repozytorium.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Otwórz `http://localhost:5173` w przeglądarce. Kopiowanie do schowka korzysta z uprawnień przeglądarki i wymaga bezpiecznego kontekstu, takiego jak localhost lub HTTPS.

## Weryfikacja

```sh
npm run typecheck
npm test
npm run build
```

Wynik kompilacji trafia do `dist/`. Aby sprawdzić build lokalnie, uruchom `npm run preview` i otwórz ścieżkę `/POZ-Assistant-Pediatria/` na adresie podanym przez Vite.

Zobacz [architekturę](docs/ARCHITECTURE.md), [instrukcję integracji modułów](docs/MODULE_INTEGRATION.md) i [stan projektu](docs/PROJECT_STATUS.md).
