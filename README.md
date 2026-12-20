# Trener MANUALplus 4110 (z dodatkiem DIN PLUS dla 620)

Symulator do nauki programowania tokarki ze sterowaniem HEIDENHAIN MANUALplus 4110.
Działa bez internetu. To pomoc do nauki, a nie oprogramowanie Heidenhain.

## Uruchomienie
- **Tablet / telefon:** ikona „MANUALplus 4110” (plik `MANUALplus4110.apk`).
- **Komputer:** otwórz `app/index.html` w Chrome/Chromium.
  F1–F8 = softkeys, cyfry, strzałki, Enter = ENT, PgUp/PgDn = STRONA, Esc = MENU, Tab = TRYB.

## Co jest w środku
- Sterowanie: Nauczenie, cykle, edytor ICP, narzędzia i pomiar, strefa ochronna, grafika, przebieg programu, DIN.
- **Nauka:** 13 lekcji krok po kroku, 6 zadań z oceną detalu, ściąga, quiz.

## Ograniczenia
- Podręcznik `aecb34.pdf` nie uczy programowania DIN. Składnia DIN pochodzi z instrukcji 620 (smart.Turn/DIN PLUS),
  na 4110 szczegóły mogą się różnić. **Programu z symulatora nie przenoś na maszynę bez sprawdzenia.**
- Polskie napisy są tłumaczeniem wg terminologii 620 i mogą się różnić od napisów na maszynie.
- Nie ma: frezowania/osi C, przecinania osiowego, toczenia poprzecznego, wpisu przyrostowego/biegunowego, półwyrobu ICP.

## Dla rozwijających
- Budowa APK: `android/build.sh` · testy: `node testy/test.js`, `node testy/test_din.js`,
  `node testy/ui_test.mjs <katalog zrzutów> 0 kl,nt,...`

## Skąd to się wzięło
- `PROMPT.md`: opis zadania przygotowany po powstaniu tej wersji, dla innych modeli AI (do porównania).
- Podręcznika `aecb34.pdf` („User Training MANUALplus 4110”, HEIDENHAIN) nie ma w repozytorium, bo jest chroniony prawem autorskim.
- HEIDENHAIN i MANUALplus to nazwy należące do ich właściciela. Projekt nie jest z nim powiązany.
