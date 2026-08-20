# Pracowita Pandzia

Lokalna, offline’owa PWA dla tabletu (iPad) — stoper do czytania, lekcji i ćwiczeń z maskotką Pandzią.

## Stack

- React + TypeScript + Vite
- Zustand + localStorage (wersjonowany dokument)
- `vite-plugin-pwa` (manifest, service worker, precache)
- CSS Modules + zmienne CSS (paleta wzięta z ilustracji Pandzi)
- Vitest (timer, storage, serie)

## Uruchomienie (Windows)

```bash
npm install
npm run dev
```

Build produkcyjny i lokalny podgląd:

```bash
npm run build
npm run preview
```

Testy:

```bash
npm test
```

## Instalacja na iPadzie (GitHub Pages)

Aplikacja jest skonfigurowana pod deploy na **GitHub Pages** (HTTPS).

### Pierwszy raz

1. Utwórz repozytorium `pracowita-pandzia` na GitHubie i wypchnij gałąź `main`
2. W repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**
3. Po pushu workflow `Deploy GitHub Pages` zbuduje i opublikuje stronę
4. Adres będzie wyglądał tak:
   `https://<twoj-login>.github.io/pracowita-pandzia/`
5. Na iPadzie otwórz ten adres w **Safari** → Udostępnij → **Dodaj do ekranu początkowego**

### Kolejne aktualizacje

Po zmianach w kodzie wystarczy `git push` na `main` — Pages zaktualizuje się samo.

### Build lokalny jak na Pages

```bash
# Windows (PowerShell)
$env:GITHUB_PAGES="true"; npm run build
```

Service worker i pełna PWA na iOS wymagają **HTTPS**. Zwykłe `http://IP:port` w LAN nie wystarczy do wiarygodnego testu offline / „Dodaj do ekranu początkowego”.

`npm run preview` nadaje się do szybkiego podglądu UI na komputerze.

## Funkcje

- Timer odporny na usypianie iPada (timestamp startu, nie tylko `setInterval`)
- Wznawianie niedokończonej sesji po zamknięciu appki
- Kategorie (Czytanie / Lekcje / Ćwiczenia + własne)
- Cele dzienne, bambusowe pędy, serie i odznaki
- Rosnący las w tle (1 roślina / pełna godzina łącznie)
- Panel rodzica chroniony lokalnym PIN-em 4-cyfrowym
- Eksport / import kopii JSON

## Dane lokalne

Wszystko jest w `localStorage` pod kluczem `pracowita-pandzia-v1`.

- PIN rodzica to **tylko blokada UI**, nie ochrona kryptograficzna.
- Safari / system może wyczyścić dane PWA — regularnie używaj **Eksportuj JSON** w panelu rodzica.

## Grafika Pandzi

Wszystkie pozy i ikony powstają z jednego arkusza ilustracji (`Gemini_Generated_Image_*.jfif`)
i trafiają do `public/assets/pandzia/`.

```bash
npm run assets        # wycina pozy i generuje ikony PWA
npm run assets:check  # podgląd wycinków na magencie (kontrola przezroczystości)
```

Skrypt `scripts/extract-panda-sheet.mjs` odcina jednolite tło arkusza, a przy tym
pomija dekoracyjne kanji i podpisy pod rysunkami. Kanji rozpoznaje po tym, że są
idealnie neutralnie szare — strój, futro i bokken mają wyraźny odcień, więc zostają.

Ścieżka do arkusza jest na górze skryptu (`SRC`); po podmianie ilustracji zmień ją
i uruchom `npm run assets`.

## Kontrola wyglądu

Zrzuty ekranu z realnej przeglądarki (iPad w pionie, telefon, desktop, panel rodzica):

```bash
npm run build
npm run preview      # w osobnym terminalu
npm run shots        # wynik w shots/
```

Skrypt korzysta z lokalnie zainstalowanego Chrome przez `puppeteer-core`, więc nie
pobiera własnej przeglądarki. Ścieżkę do Chrome ustawia stała `CHROME`
w `scripts/screenshot.mjs`.

## Paleta

| Rola | Kolor |
| --- | --- |
| Kontur / tekst | `#232A33` |
| Strój ninja | `#3D4450` |
| Opaska, akcent | `#5D7A6B` |
| Futro / karty | `#F4F2EA`, `#FBFAF5` |
| Tło (arkusz) | `#CDCCC8` |
| Drewno bokkena | `#C4A574` |
| Złoto nagród | `#E8C547` |

## Struktura (skrót)

- `src/hooks/useTimer.ts` — logika timera
- `src/store/useAppStore.ts` — stan i persistencja
- `src/utils/storage.ts` — walidacja localStorage
- `src/utils/statistics.ts` — cele, pędy, serie, wykres
- `src/screens/` — Polana, Odznaki, Panel rodzica
