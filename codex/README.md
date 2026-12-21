# Trener MANUALplus 4110 i 620 · Linux 1.2.2 i Android 1.2

**Wyłącznie do nauki. Nie przenoś programu na prawdziwą maszynę bez niezależnej weryfikacji.** Nazwy polskich klawiszy są moim tłumaczeniem. Składnia DIN i zachowanie konkretnej maszyny nie są potwierdzone dla 4110.

## Pobierz aplikację

| Wersja | Pobierz | Wymagania |
| --- | --- | --- |
| Android 1.2 | [Instalator APK](https://github.com/dominikmaslak11/trener-manualplus-4110-codex/releases/download/v1.2.2/Trener4110.apk) | Android 8.0 lub nowszy, ekran poziomy |
| Linux 1.2.2 | [Pakiet DEB](https://github.com/dominikmaslak11/trener-manualplus-4110-codex/releases/download/v1.2.2/trener4110_1.2.2_all.deb) | Debian z GTK 3 i WebKitGTK 4.1 |
| Wersja przenośna 1.2.2 | [ZIP z instrukcją i ćwiczeniami](https://github.com/dominikmaslak11/trener-manualplus-4110-codex/releases/download/v1.2.2/Trener4110-Linux.zip) lub [sam HTML](https://github.com/dominikmaslak11/trener-manualplus-4110-codex/releases/download/v1.2.2/Trener4110-Linux.html) | Aktualna przeglądarka, bez instalacji |

[Wydanie na GitHubie](https://github.com/dominikmaslak11/trener-manualplus-4110-codex/releases/tag/v1.2.2) · [Sumy kontrolne SHA-256](release/v1.2.2/SHA256SUMS.txt)

[Wybór tokarki](wyniki/wybor-tokarki.png) · [Widok 620 w 3D na ekranie 1440 × 900](wyniki/620-dell-1.2.2.png) · [Próby działania 1.2.2](wyniki/testy-1.2.2.txt) · [Sprawdzenie zapisu i wyłączenia](wyniki/testy-1.2.1.txt) · [Próby wersji 1.2](wyniki/testy-1.2.txt)

## Uruchomienie

**Linux i Dell D630** — rozpakuj [paczkę na pendrive](Trener4110-Linux.zip). Otwórz [wersję przenośną](Trener4110-Linux.html) w Firefoksie ESR lub zainstaluj [pakiet Debiana](trener4110_1.2.2_all.deb). [Instrukcja dla Linuksa](LINUX.md) opisuje instalację, skróty i kopię zapasową.

Wersja linuksowa 1.2.2 przyspiesza obsługę klawiszy, przełączanie trybów i rysowanie obróbki. W ruchu bryła ma lżejszy podgląd. Po zatrzymaniu lub puszczeniu myszy wraca pełna szczegółowość. Obliczenia i pomiary korzystają z tej samej siatki co poprzednio.

Na tablecie otwórz **Trener 4110** i trzymaj ekran poziomo. Instalator to `Trener4110.apk`. Na komputerze otwórz `index.html` w aktualnym Chrome. Pozostaw w tym samym folderze wszystkie pliki JS i CSS. Do pracy nie potrzeba internetu ani serwera.

Programy, kontury, narzędzia i postępy zostają w pamięci lokalnej. APK i przeglądarka mają osobne zapisy. Przeniesienie katalogu, tryb prywatny, wyczyszczenie danych lub odinstalowanie aplikacji mogą pozbawić Cię dostępu do zapisu.

## Zmiana tokarki i widoku

Przy pierwszym uruchomieniu wybierz **4110** albo **620**. Później służy do tego **Tokarka ⇄** pod ekranem. Program pamięta ostatni wybór. Wcześniejsze dane są przypisane do 4110. Programy C, kontury, narzędzia, ustawienia i lekcje są oddzielne. Przed zmianą zapisz otwarty formularz. Zmiana przerywa symulację. Skrót porównawczy znajdziesz w **Ściąga → 4110 ↔ 620**.

**2D / 3D** przy rysunku przełącza przekrój i bryłę z wyciętą ćwiartką. Obracaj myszą albo palcem. Wybór widoku jest wspólny dla obu tokarek i zapamiętywany. Pomiar Z, tory, edycja ICP i rysunki wymiarowe korzystają z 2D. Przycisk 3D przywraca bryłę. Przy pracy na 620 dodatnie X biegnie w dół ekranu 2D. Z jest dodatnie w prawo.

## Zapis i wyłączenie komputera

Po zainstalowaniu wersji linuksowej 1.2.2 wybierz **Menu → Wyłącz** poza lekcją. Trener zapisze pracę na obu tokarkach i sprawdzi odczyt. Wybierz **Wyłącz komputer**, żeby zamknąć system. Zapisz wcześniej dokumenty w innych aplikacjach. Domyślne **Anuluj** pozostawia komputer włączony i zachowuje zapis. Jeśli zapis się nie uda, trener zablokuje wyłączenie.

Po powrocie zobaczysz zachowany materiał. Napędy pozostają zatrzymane. Jeśli wyszedłeś przez Menu podczas wpisywania cyklu, elementu ICP lub danych narzędzia, przy właściwym programie wybierz **Wznów wpis**. Trener zapamiętuje ostatni szkic każdego programu C.

**Alt+F4** zamyka sam trener. W lekcji, przeglądarce i aplikacji na tablecie „Wyłącz” dotyczy tylko symulowanego sterowania.

## Pierwsze kroki na 620

- Zacznij od **Nauka → Rowek na czole → Rozpocznij**. Kolejne lekcje obejmują stożek zewnętrzny i wewnętrzny, DIN 76 z gwintem, wybieg API i DIN PLUS. „Pokaż mi” wykonuje jeden krok. Lekcje pracują na oddzielnym materiale.
- Samodzielnie wybierz **Nauczyc → Cykl wstawić → 7 → 7**. Wpisz pręt Ø60 × 100 z K0, I0 i chwytem 20. Zakończ wpis i zapisz cykl. Wstaw **5 → 8**. Przecinak czołowy T16 ma 2 mm. Podaj X20, Z2, X2 32, Z2 −5, P1,5. Po zapisaniu wybierz **Przebieg progr. → Symulacja → Pomiar Z**. Przy Z−3 ma pozostać rdzeń Ø20 i materiał od Ø32 do Ø60. W Z−5,1 jest znów pełny przekrój.
- W **Przebijaniu** znajdziesz też ICP osiowo. Wybierz FK i wpisz w ICP profil od krawędzi do krawędzi, z X zmieniającym się w jednym kierunku. Wcięcie plan jest pod **4 → 9**. Wariant **Rozszerz.** daje dodatkowe pola. B1 i B2 ujemne oznaczają fazki, dodatnie promienie. ET ogranicza pojedyncze wcięcie w rozszerzonym przecięciu osiowym i w ICP osiowo.
- **6 → 8** otwiera gwint stożkowy, **6 → 9** gwint API. Przygotuj najpierw odpowiedni stożek. Wpisz X1, X2 albo X1 i kąt W na stronę. Drugą metodę wyłącz, czyszcząc zbędne pole przez CE. **Znak W to założenie trenera.** Dodatni oznacza wzrost średnicy w drodze od Z1 do Z2. Przy 1:16 kąt wynosi ok. 1,79°. WE oznacza kąt wybiegu API. T8 służy do gwintu zewnętrznego, T20 do wewnętrznego. Dla automatycznej głębokości zostaw U puste. Przy ręcznym wpisie U wewnątrz jest ujemne.
- **6 → 4** wybiera DIN 76, **6 → 5** i **6 → 6** wybierają DIN 509 E i F. Formy H, K, U są pod **6 → 1, 2, 3**. Dla F i K wypróbuj wąski T18. Zwróć uwagę na komunikaty o resztce. Przed podcięciem przygotuj walec i odsadzenie.

## Pliki i własne detale

Na głównym ekranie Maszyna, poza lekcją, naciśnij **Pliki**. Wcześniej wybierz swój program w Nauczeniu i wróć przez Menu. Możesz zapisać ten program razem z półwyrobem, ICP i narzędziami albo kopię całego zapisu wybranej tokarki. Dla dwóch tokarek zapisz dwie kopie.

**Importuj plik** najpierw pokazuje zmiany. Przy zajętych numerach C, N lub T program proponuje wolne i poprawia odwołania. Numery bloków DIN pozostają bez zmian. Identyczny wpis jest rozpoznawany. Scalanie kopii zachowuje miejscowe ustawienia i postępy. Pełne zastąpienie danych tej tokarki wymaga osobnego wyboru **Przywróć całą kopię** i potwierdzenia. Przed tym zrób własną kopię.

1. Wybierz 4110 i zaimportuj `detal/wyniki/Proba/zadanie.json` lub odpowiedni plik z ProbaGwint. Otworzy się rysunek. F6 daje kolejne podpowiedzi, F1 pokazuje wymiary.
2. Napisz program samodzielnie lub osobno wczytaj `przyklad-program.json` z tego samego katalogu.
3. Wybierz **Menu → Przebieg → Grafika**, potem **Menu → Zadania → swój detal → Oceń**. Porównywany jest ostatni stan materiału. [Jak utworzyć kolejny detal](detal/README.md) i [odczyt szkiców](ODCZYT.md).

Plik wymiany to JSON w UTF-8 do 1 MiB. Pola `format` (Trener4110), `version` (1), `kind` (program, backup lub task) i `data` oznaczają format, wersję, rodzaj i zawartość. Pole `machine` określa 4110 albo 620. Starsze pliki bez tego pola należą do 4110. Plik dla innej tokarki otworzysz po zmianie profilu. Program zawiera także tekst DIN, powiązane dane i ustawienia. Kopia zawiera też postępy i własne zadania. Zadanie zawiera wymiary i profil. Import nie wykonuje programu. Składnię roboczego DIN sprawdź w edytorze. Jest to format trenera, bez potwierdzenia zgodności z plikami tokarki.

## Pierwsze ćwiczenie na 4110

1. Wybierz **Lekcje → Trzpień gwintowany → Rozpocznij**. Kolejny klawisz ma żółtą obwódkę. „Pokaż mi” wykonuje pojedynczy krok. „Zakończ” wychodzi z lekcji. Możesz wznowić ją później.
2. **Enter** zamyka pole, **Store** kończy formularz. Przy cyklu wybierz potem „Grafika”, „Powrót” i „Zapisz”. Zmianę T potwierdź przyciskiem „Zmiana T”, po czym naciśnij START.
3. Po ukończeniu lekcji detalu wybierz **Zachowaj kopię**, aby pracować dalej na własnych danych. Sprawdź własną tabelę T. Bez tej opcji program pozostaje w ćwiczeniu.
4. W **Przebiegu** „Grafika” liczy całość. START uruchamia ruch od zaznaczonego cyklu. Przy starcie od środka najpierw przygotuj właściwy stan materiału. Dotknij detalu w grafice albo wybierz „Pomiar Z” i wpisz pozycję. „Widok” przełącza obróbkę, tory i ślad.
5. Przy pracy samodzielnej wybierz **Zadania → rysunek**. W Nauczeniu lub DIN wybierz wolny numer programu, obrób detal, a potem wróć przez Menu do tego zadania i naciśnij **Oceń**. Oceniany jest ostatni przekrój. Na trzpieniu F5 przełącza założenie o narożu przy Z−70.

## Skróty 4110

- Nowy program wybierzesz przez **Nauczenie → Programy → numer → Wybierz**. Wprowadź wolny numer, żeby zacząć od zera.
- „Dodaj cykl” i **7, 7** oznacza pręt. **4, 1** wybiera ICP wzdłuż, **4, 2** ICP plan, **5, 4** rowek ICP. Otwórz „Edytuj ICP”, wybierz „Wstaw el.” i podaj początek. W menu linii **5** otwiera formy. CE czyści pole. Nieznane końce zostaw puste.
- X podajesz jako średnicę. P w toczeniu zgrubnym jest na promień. Dodatnia DX zmniejsza średnicę. Dla gwintu F1 jest skokiem. W ćwiczeniach S dla T8 oznacza obr/min.
- Na komputerze użyj F1–F8, cyfr, strzałek, Enter, Ctrl+Enter dla Store, Backspace, Delete, Home dla Menu i Esc dla powrotu. W edytorze tekstu użyj także klawiatury ekranowej.
- W DIN przycisk „Segmenty” przełącza zestaw poleceń. „Przykład” wstawia program 620 do pustego edytora. Pomoc znajdziesz w **Ściąga → DIN**.

Trener liczy materiał na przekroju i pokazuje go w 2D lub 3D. Cykle, oprawki i ruch maszyny są uproszczone. Nie odtwarza całego PLC, każdej wersji dialogów ani pełnego DIN PLUS. Szczegóły, testy i ograniczenia zawiera [raport](RAPORT.md).
