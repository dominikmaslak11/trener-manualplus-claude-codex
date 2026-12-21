# Trener MANUALplus 4110 i 620 na Linuksie

## Pierwsze uruchomienie na Dellu D630

1. Rozpakuj `Trener4110-Linux.zip` i skopiuj katalog na dysk laptopa.
2. Otwórz **Trener4110-Linux.html** w aktualnym Firefoksie ESR. Ten jeden plik zawiera wszystkie lekcje, rysunki i symulator. Działa bez sieci, instalacji, serwera i Javy.
3. Naciśnij **F11**, żeby wypełnić ekran. Wybierz **4110 → Lekcje → Trzpień gwintowany → Rozpocznij**. Żółta ramka oznacza następny klawisz. Przycisk **Pokaż mi** wykonuje jeden krok.
4. Naciśnij **F9**, żeby powiększyć rysunek. Ponowne naciśnięcie przywraca klawiaturę, pokrętło posuwu i przyciski maszyny. W trakcie nauki warto je zostawić widoczne.

**Jeśli chcesz używać wersji z menu, zainstaluj ją przed rozpoczęciem dłuższych ćwiczeń.** Przeglądarka, aplikacja linuksowa i tablet mają oddzielne zapisy. W przeglądarce używaj zwykłego okna i otwieraj plik z tego samego miejsca. Gdy pojawi się „Brak zapisu lokalnego”, dane mogą zniknąć po zamknięciu.

## Dell i wybór symulatora

Docelowy laptop ma według opisu Debiana 13 amd64, XFCE i ekran 1440 × 900. Do programu wystarcza Python 3, GTK 3 i WebKitGTK 4.1. Nie używa Javy, serwera ani portu sieciowego. Polecenie `trener4110` otwiera okno pełnoekranowe i w normalnym uruchomieniu czeka na zamknięcie. Zamknij przez Alt+F4 lub Ctrl+Q. Istniejący ekran wyboru wywołuje tę nazwę. Nie dodano drugiego autostartu. Instalacja, kafelek i ikona na pulpicie Della nie zostały sprawdzone na laptopie.

**Tokarka ⇄** przełącza osobne zapisy. Poprzedni zapis zostaje przypisany do 4110. Po wybraniu 620 zacznij od Nauka → Rowek na czole. Przycisk **2D / 3D** przy detalu przełącza rysunek i bryłę. Obróć ją przeciągając myszą. Pomiar Z przywraca przekrój.

## Własne okno i ikona w menu

Przed zmianami w systemie sprawdź wynik próby w katalogu z pakietem. Jeżeli APT przewiduje usunięcie pakietów, przerwij instalację.

```sh
apt-get -s install ./trener4110_1.2.2_all.deb
```

Po pomyślnej próbie właściwa instalacja wymaga uprawnień administratora.

```sh
sudo apt install ./trener4110_1.2.2_all.deb
```

Przy pierwszej instalacji APT może potrzebować internetu do pobrania bibliotek. Potem otwórz **Trener 4110 i 620** z menu aplikacji lub wpisz `trener4110` w terminalu. Program działa lokalnie i rysuje bez sprzętowego przyspieszenia grafiki.

Pakiet zawiera kod wspólny dla różnych architektur. Debian 12 Bookworm udostępnia [WebKitGTK 4.1](https://packages.debian.org/bookworm/libwebkit2gtk-4.1-0), [powiązania WebKit](https://packages.debian.org/bookworm/gir1.2-webkit2-4.1) oraz [Firefox ESR](https://packages.debian.org/bookworm/firefox-esr) także dla i386. Na laptopie polecenie `dpkg --print-architecture` pokaże architekturę systemu, a `cat /etc/debian_version` jego wersję. Jeżeli APT nie znajdzie wymaganych pakietów, skorzystaj z pliku HTML.

## Płynność na starszym laptopie

Wersja 1.2.2 ogranicza liczbę odrysowywanych elementów. W czasie ruchu i obracania myszą widok 3D ma mniejszą rozdzielczość. Zatrzymanie obróbki lub puszczenie myszy przywraca pełny rysunek. Obliczenia nie zależą od rozdzielczości obrazu. Pomiar Z nadal korzysta z dokładnego przekroju 2D.

Przed aktualizacją zapisz bieżącą pracę i zamknij trener przez Alt+F4. Zainstaluj nowy pakiet na dotychczasowym. Nie usuwaj wcześniejszego pakietu ani danych. Po aktualizacji sprawdź wersję przez `dpkg-query -W trener4110`. Jeśli ćwiczysz w pliku HTML, zastąp go w tym samym miejscu po zrobieniu kopii danych przez Pliki.

W katalogu źródłowym są dwa testy, `/usr/bin/python3 test/speed.py --installed` i `/usr/bin/python3 test/motion.py --installed`. Uruchamiaj je osobno jako zwykły użytkownik w aktywnej sesji graficznej. Każdy otwiera okno z nowym zapisem tymczasowym. Pierwszy mierzy czas pracy kodu. Drugi obserwuje kolejne położenia narzędzia podczas ruchu, sprawdza STOP, wznowienie i średnicę po przejściu noża. Oba mają wyłączone sterowanie zasilaniem.

## Zapis pracy i wyłączenie Della

Od wersji 1.2.1 aplikacji zainstalowanej z pakietu Debiana możesz wyłączyć cały komputer.

1. Zapisz także dokumenty w innych aplikacjach. W trenerze zakończ lekcję, jeśli ją wykonujesz. Na ekranie **Maszyna** wybierz **Wyłącz** lub F1.
2. Trener zatrzyma napędy, zapisze obie tokarki i sprawdzi odczyt. Błąd zapisu blokuje wyłączenie. Usuń przyczynę błędu i ponów próbę bez zamykania trenera.
3. W osobnym oknie wybierz **Wyłącz komputer**. Domyślne **Anuluj** albo Esc pozostawia otwarty trener i zachowuje zapis. Możesz w ten sposób zapisać materiał bez wyłączania komputera.

Program wysyła zwykłe żądanie wyłączenia przez usługę systemową login1. System może poprosić o potwierdzenie uprawnień. Gdy odmówi lub usługa jest niedostępna, trener wyświetli komunikat i pozostanie otwarty. Nie wymusza zamknięcia.

**Alt+F4 i Ctrl+Q** zamykają tylko aplikację. W przeglądarce, na tablecie oraz w lekcji 4110 „Wyłącz → Enter → Włącz” jest ćwiczeniem i nie wyłącza urządzenia.

## Klawiatura

| Klawisz | Działanie |
| --- | --- |
| F1–F8 | Funkcje opisane pod ekranem |
| F9 | Ukrycie lub pokazanie prawej klawiatury |
| F10 | START symulacji |
| Spacja lub Pause | STOP symulacji. W edytorze spacja wstawia odstęp |
| F11 | Pełny ekran lub powrót do okna |
| Enter / Ctrl+Enter | Następne pole / Store |
| T | Potwierdzenie zmiany narzędzia poza edytorem |
| Home / Esc | Menu główne / powrót poza edycją tekstu |
| Strzałki / PgUp / PgDn | Przesuwanie kursora i przewijanie |
| Backspace / Delete | Cofnięcie cyfry / CE |
| Ctrl+Q | Zamknięcie zainstalowanej aplikacji |

Jeżeli przeglądarka przejmie skrót, użyj odpowiedniego przycisku na pulpicie. Sposób tworzenia programu, pomiary i ocenianie detali opisuje [instrukcja trenera](README.md#pierwsze-ćwiczenie-na-4110).

## Zapis i kopia zapasowa

Wersja z menu automatycznie zapisuje programy, kontury, tabelę narzędzi, ustawienia i postępy w pliku `~/.local/share/trener4110/stan.json`. Jeśli zmieniono zmienną `XDG_DATA_HOME`, plik leży w jej podkatalogu `trener4110`. Zapis obejmuje postępy lekcji. Przerwany przejazd trzeba uruchomić ponownie.

Dodatkowo przy **Wyłącz** w tym samym katalogu powstaje `warsztat.json.gz`. Trener zapisuje kształt materiału, w tym otwór i rowki czołowe, wybrany cykl, kontur, krok ruchu i nastawę posuwu dla każdej używanej tokarki. Przy wyjściu przez Menu zachowuje ostatni niedokończony wpis dla każdego programu C. Wybierz ten program i **Menu → Wznów wpis**, żeby dokończyć cykl, element ICP, narzędzie lub nastawę. Napędy pozostają zatrzymane.

Trener wczyta warsztat, jeśli odpowiada on zapisowi w `stan.json`. Jeśli po anulowaniu wyłączenia zrobisz dalsze zmiany, przed wyjściem ponownie wybierz **Wyłącz**. Zwykłe zamknięcie okna nie odświeża pliku warsztatu. Kopia eksportowana przez Pliki obejmuje dane zatwierdzone w programie. Szkice i kształt materiału pozostają na komputerze.

Do przenoszenia użyj **Menu → Pliki** i wybierz eksport programu lub kopię aktywnej tokarki. Pełny zestaw dla obu wymaga dwóch kopii. Na drugim urządzeniu otwórz Pliki, wybierz import, sprawdź proponowane numery i zatwierdź. Przywracanie pełnej kopii zastępuje dane po dodatkowej zgodzie. Instalator i HTML nie zawierają prywatnych programów.

Wybierz 4110 i wczytaj zadanie.json z katalogu detal/wyniki/Proba lub ProbaGwint. Osobny przyklad-program.json zawiera rozwiązanie. Po jego wczytaniu wybierz Menu → Przebieg → Grafika, a następnie Menu → Zadania → wybrany detal → Oceń.

## Sprawdzone środowisko

Wersja 1.2.2 przeszła próby przejazdu, zatrzymania i wznowienia w 2D i 3D w maszynie wirtualnej. Osiągnięta średnica po próbnym przejeździe 60 mm wyniosła w obu widokach 54 mm. Czas na rzeczywistym Dellu trzeba zmierzyć osobno.

Wersję 1.2 uruchomiono w odizolowanym środowisku Kali amd64, XFCE, z emulowanym Core 2 Duo i ekranem 1440 × 900. Przeszły pełny ekran, Alt+F4 z kodem 0, zapis wyboru 620, odtworzenie obu profili, okna plików, F9 i obrót 3D myszą. Po błędzie nieobsługiwanej instrukcji procesora aplikacja GTK domyślnie wyłącza optymalizację DFG w swoim procesie WebKit. Rzeczywisty Dell, CPU podczas obróbki i 32-bitowe biblioteki Debiana pozostają niesprawdzone.

**Wyłącznie do nauki.** Symulator upraszcza rzeczywiste sterowanie. Nie uruchamiaj na tokarce programu z ćwiczeń bez niezależnej weryfikacji.
