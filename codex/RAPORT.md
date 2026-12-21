# Raport z prób trenera MANUALplus 4110 i 620

## Linux 1.2.2 · płynność na starszych komputerach

W formularzu pojedyncza cyfra zmienia tylko zawartość wybranego pola. W ruchu trener aktualizuje odczyty X, Z i prędkość wrzeciona oraz dotychczasowe płótno. Podczas rysowania w 3D program ponownie wykorzystuje bufor głębokości i wypełnia fragmenty trójkątów wierszami. Uproszczony podgląd działa podczas ruchu i przeciągania. Po zatrzymaniu wraca pełny obraz. Na pulpicie ograniczyłem koszt cieni, tła i skalowania. [Zrzut GTK z maszyny wirtualnej](wyniki/620-dell-1.2.2.png).

Dla prostych przejazdów po walcu wykorzystuję najniższy punkt ostrza w dostępnym przedziale. Przy obliczaniu obwiedni długie odcinki o stałym promieniu można przetworzyć razem. Dla pozostałych kształtów zostaje poprzedni algorytm. Zachowałem krok 0,0005 mm. Zegar uwzględnia czas obliczeń i rysowania. Jeśli komputer nadąża, trener pokazuje też pozycję pośrednią prostego przejazdu.

### Próby porównawcze w QEMU

Kali amd64, XFCE, emulowany Core 2 Duo, 2560 MiB RAM, 1440 × 900. Pakiety z obu wersji rozpakowano przez dpkg-deb w gościu. Poniżej są czasy kodu w WebKitGTK z testu speed.py. Czas na fizycznym laptopie zależy także od sterownika grafiki i obciążenia. Równolegle trwały inne próby, więc wyniki są orientacyjne.

| Czynność | Liczba prób w serii | Średnia 1.2.1 | Średnia 1.2.2 |
| --- | ---: | ---: | ---: |
| Przejście do Nauczenia i z powrotem | 4 | 146 ms | 88 ms |
| Wpisanie lub usunięcie cyfry | 12 | 87 ms | poniżej 1 ms |
| Plan toczenia walca | 1 | 2361 ms | 997 ms |
| Obliczenie skrawania na odcinku 3 mm | 10 | 106 ms | 10 ms |
| Krok z rysowaniem w 2D | 8 | 203 ms | 72 ms |
| Krok z rysowaniem w 3D | 4 | 468 ms | 126 ms |
| Ponowne rysowanie nieruchomej bryły bez zmiany danych | 8 | 42 ms | 2 ms |

W osobnej próbie `test/motion.py` obserwowałem przejazd 60 mm przez requestAnimationFrame. Zmierzony czas w 2D zmalał z 90,45 s do 4,66 s. W 3D poprzednia wersja nie ukończyła całego testu w limicie 180 s. Na 1.2.2 przejazd 3D trwał 5,07 s. W 1.2.2 zanotowano 13 pozycji w każdym widoku. Najdłuższe odstępy wyniosły 673 ms w 2D i 613 ms w 3D. W obu przypadkach STOP, wznowienie, odczyty X/Z i średnica Ø54 przeszły kontrolę. Emulator nadal pokazuje przerwy. Nie mam pomiarów płynności z fizycznego Della. Próba SSH zakończyła się lokalnym błędem uprawnień pliku konfiguracyjnego.

### Poprawność

- `test/performance.cjs` porównał 128 punktów obwiedni z pełnym przeszukaniem oraz wszystkie próbki promienia zewnętrznego i otworu w 144 wariantach prostego przejazdu. Dodatkowo wykonałem te 144 porównania z kodem 1.2.1. Wyniki się zgadzały.
- W pełnej jakości obrazów rowka i gwintu 550 × 320 nie zmienił się obrys detalu. Próby objęły też obrót myszą, bezczynność, przełączanie 2D/3D i obu sterowań, F9, 20 lekcji, 1154 kroki, dwa detale kontrolne, import i eksport.
- Przeszły testy zapisu, ponownego uruchomienia, anulowania i odmowy systemu. Testowy odbiornik na prywatnej magistrali D-Bus potwierdził żądanie. Po 13 s obserwacji w 1.2.2 nie powtórzył się komunikat WebKitu o opóźnieniu kończenia procesu. Nie wyłączałem fizycznego komputera. Tablet zachowuje APK 1.2.

[Wyniki pomiarów i testów 1.2.2](wyniki/testy-1.2.2.txt)

## Linux 1.2.1 · zapis przed wyłączeniem komputera

Poza lekcją **Menu → Wyłącz** w aplikacji GTK zatrzymuje ruch i zapisuje pracę. Plik `stan.json` zawiera dane obu tokarek. Plik `warsztat.json.gz` przechowuje ten sam stan wraz z materiałem i ostatnim szkicem dla każdego programu C. Każdy plik powstaje w pliku tymczasowym w tym samym katalogu. Po synchronizacji zawartości, podmianie nazwy i synchronizacji katalogu aplikacja porównuje zapisane bajty z oczekiwanymi. Gdy stan się zmieni, trener pomija starszy warsztat. Zwykłe zamknięcie okna pozostawia dotychczasowy mechanizm zapisu.

Po udanym zapisie domyślną odpowiedzią jest **Anuluj**. Dopiero **Wyłącz komputer** wysyła żądanie `PowerOff(true)` do usługi systemowej login1. System może poprosić o autoryzację. Aplikacja nie używa sudo. Lekcje, plik HTML i tablet zachowują symulację wyłączenia sterowania. Do pakietu dołączono dotychczasowy APK 1.2, kod 3.

- `test/power.py` zaliczył 11 prób. Obejmują awarię synchronizacji, brak miejsca, odmowę podmiany pliku, błąd kompresji, niezgodność odczytu, uszkodzony profil, brakujące dane, anulowanie, odmowę systemu i kolejność operacji.
- W maszynie wirtualnej `test/power_ui.py --installed` kliknął „Wyłącz” i aktywował domyślną odpowiedź w oknie GTK. Po ponownym uruchomieniu sprawdził oba profile, program DIN, postęp lekcji, średnice po wcięciu osiowym, szkice konturu ICP w C1 i narzędzia w C2 oraz niedokończony gwint na 620. Potwierdzenie po symulowanej odmowie wyłączenia zamknęło okno testowe. Żądanie wyłączenia zastępowała atrapa.
- `test/power_bus.py --installed` uruchomił w maszynie wirtualnej osobny proces dbus-daemon i testowy odbiornik login1. Odbiornik potwierdził pojedyncze wywołanie PowerOff z możliwością autoryzacji. Nie kontaktował się z systemową usługą zasilania.
- W łącznej próbie WebKit po zamknięciu okna zgłosił opóźnienie kończenia procesu. Osobna próba także pokazała ten komunikat. Sprawdzono ponowny odczyt danych. Nie sprawdzono fizycznego wyłączenia komputera ani uprawnień użytkownika Della.

[Wyniki wersji 1.2.1](wyniki/testy-1.2.1.txt) zawierają też próby silnika, 20 lekcji, import, eksport, bryłę i detale kontrolne.

## Wersja 1.2 · wybór tokarki

Źródłem dla profilu 620 była dostarczona polska instrukcja NC 548431-18 z października 2023 r. Korzystałem z tekstu przygotowanego przez pdftotext -layout. Sprawdziłem m.in. strony 51–55, 77–80, 122–124, 168, 173–178, 197, 226–239, 244, 248, 282–300, 340–351, podcięcia od strony 360 i tabele 789–790. PDF i jego kopia tekstowa nie wchodzą do paczek. Kod profilu, materiały i bryła powstały w tym projekcie. Nie kopiowałem drugiej aplikacji.

Pierwszy wybór przypisuje dotychczasowe dane do 4110. Trener nadal używa dotychczasowego klucza przeglądarki i pliku stan.json w GTK. Wpisy 4110 pozostały na głównym poziomie zapisu, obok pojawił się niezależny zestaw 620. Wybór tokarki i 2D/3D są pamiętane. Trwały zapis obejmuje programy, kontury, narzędzia, ustawienia, zadania oraz postęp lekcji. Po przełączeniu trzeba ponownie uruchomić symulację. Niezatwierdzony formularz się zamyka. Pliki z wcześniejszej wersji bez oznaczenia tokarki są traktowane jako 4110. Kopie obejmują jeden profil.

## Co sprawdziłem w 1.2

- `node test/check.js` zaliczył 19 prób wcześniejszego silnika. `node test/exchange.cjs` sprawdził scalanie i odrzucenie 27 błędnych plików. Powtórzono również oba testy CAD oraz obróbkę i ocenę obu niezależnych detali próbnych.
- `node --max-old-space-size=64 test/lessons.cjs` przeszedł w zbudowanym HTML 14 lekcji 4110 (766 kroków i dodatkowo 194 ruchy ciągłe) oraz 6 lekcji 620 (388 kroków). Używa zastępczego ekranu, ale wywołuje polecenia formularzy i rzeczywiste obliczenia. Po powrocie do 4110 dane były identyczne. Dodatkowo sprawdza zapisy lekcji, eksport i ponowne wczytanie.
- `node test/plus.cjs` mierzy także wariant z W, API wewnętrzny, wycofanie w Z, ET, Qn, ICP czołowe, fazę, promień, wcięcie plan, podcięcia i remapowanie FK oraz T. Test przy odsadzeniu porównuje przed i po każdym ruchu wszystkie próbki promienia. Przy P2,1 żadne przejście nie zdjęło więcej niż 2,1 mm. Import innego profilu jest blokowany przed zapisaniem zmian.
- `node test/solid.cjs` sprawdza zmiany pikseli po skrawaniu i obrocie. Przekazuje syntetyczne zdarzenia myszy i dotyku. Przy 25 odświeżeniach tego samego widoku licznik przeliczeń bryły nie wzrósł. Zdarzenie programowe nie zastępuje testu palcem na ekranie tabletu.
- `test/profiles.py --installed` w odizolowanym środowisku Kali amd64, XFCE, 1440 × 900, QEMU Core 2 Duo i 2560 MiB RAM otwiera próbny zapis w formacie 1.1. Sprawdziłem wybór 620, osobne narzędzia, obrót myszą X11, brak nowych klatek w spoczynku, rowek i automatyczny pomiar 2D, dostęp do okien Pliki i Tokarka po F9, ponowne utworzenie okna i odtworzenie obu profili. [Ekran GTK](wyniki/620-3d.png). W tej próbie pliki pakietu rozpakowano przez dpkg-deb w gościu.
- W tej samej maszynie wirtualnej `test/documents.py --installed` przeszedł eksport i import C1 przez rzeczywiste okna GTK. `test/linux.py --installed` odtworzył C9, DIN, T6, kontur i stan lekcji. Osobne wywołanie `trener4110` otworzyło [wybór tokarki](wyniki/wybor-tokarki.png) w rozdzielczości 1440 × 900. Przy pierwszej próbie kliknięcie po 20 sekundach nie potwierdziło zapisu. Powtórzenie po wyświetleniu okna potwierdziło 620 w pliku przed i po zamknięciu. Alt+F4 zakończyło proces kodem 0.
- W Firefoksie ESR pod XFCE w tej samej rozdzielczości [sprawdziłem również 388 kroków 620](wyniki/620-firefox.png) przez klikanie podświetlonych klawiszy w przeglądarce. Test sprawdzał, czy środek przycisku jest dostępny. Wcześniej na tej samej stronie przeszły import i ocena obu detali próbnych z programowym podaniem plików. `python3 test/browser-files.py` przygotowuje tę stronę w .work/test.html. Używać wyłącznie w pustym profilu testowym.
- Pierwsze uruchomienia 3D kończyły proces WebKit na emulowanym Core 2 Duo błędem nieobsługiwanej instrukcji SIGILL. Samo wyłączenie optymalizacji FTL nie pomogło. Po ustawieniu `JSC_useDFGJIT=false` w programie GTK próba przeszła, także w zbudowanym pakiecie. Nie zmieniałem ustawień systemu. Dotyczy to użytej wersji WebKitGTK i emulatora.
- Zbudowałem APK 1.2 z kodem wersji 3, w tym samym pakiecie i z tym samym podpisem co 1.0. Sprawdziłem uprawnienia, podpis i zgodność zasobów APK ze źródłami. `adb devices -l` nie uzyskało dostępu do magistrali USB i gniazda ADB. Nie instalowałem aktualizacji na tablecie. Odczyt po aktualizacji, okno plików Androida i obrót palcem na fizycznym urządzeniu pozostają niesprawdzone.
- **Nie połączyłem się z fizycznym Dellem.** Lokalny klient SSH przerwał dwie próby przed nawiązaniem połączenia. W tym środowisku właściciel wskazanego przez SSH pliku systemowego jest widoczny jako UID 65534. Nie omijałem konfiguracji. Nie było próby APT na laptopie, instalacji, kontroli ikony, powrotu do ekranu wyboru ani sprawdzenia drugiej aplikacji. Nie mam pomiarów CPU Della w spoczynku i podczas skrawania. Nie zmieniałem plików ani usług Della.

[Wyniki końcowych prób](wyniki/testy-1.2.txt). Do sprawdzenia na Dellu przygotowałem też osobny miernik linux/pomiar_cpu.py. Lokalny test kontrolny z podrzędnym procesem wykonującym obliczenia przez jedną sekundę pozwolił potwierdzić zliczanie czasu procesora. Miernik próbuje odczytać co 0,25 s wskazany proces i jego potomków. Bardzo krótkie procesy mogą nie zostać zauważone.

### Kontrole wymiarów w lekcjach 620

| Ćwiczenie | Co sprawdza test |
|---|---|
| Przecięcie osiowo | Od Z0 do Z−5 rdzeń Ø20 i materiał od Ø32 do Ø60. W Z−5,001 pozostaje pełny pręt |
| Stożek zewnętrzny | Od Ø30 do Ø31,25 na 20 mm. Przy Z−12 i F1 1,5 dno Ø28,9098 |
| Stożek wewnętrzny | Od Ø32 do Ø30,75 na 20 mm. Przy Z−12 i F1 1,5 dno Ø32,8739 |
| DIN 76, następnie gwint | FP 1,5, I 2,3, K 5,2, R0,8, W30°. W Z−18,5 dno podcięcia Ø27,7. W Z−9 dno gwintu Ø28,1598 |
| API | Przy Z−19,5 i WE 15° głębokość na promieniu wynosi 0,5 × tan 15°. Wariant wewnętrzny sprawdza też test silnika |
| DIN PLUS | Program z segmentami i pomiar. Tak jak wcześniej zgłasza resztkę 0,160 mm na średnicy przy Z−35. Lekcja uczy odczytu, nie zalicza tej resztki jako zgodnego wymiaru |

Pierwsza próba stożka z ostrym stopniem zostawiła 0,775 mm na średnicy. W lekcjach przygotowania stożka wprowadziłem R0,4 na końcu. Wartości w tabeli dotyczą uproszczonego przekroju trenera.

### Założenia i ograniczenia 620

- Znak W nie jest potwierdzony dla tokarki użytkownika. Przyjmuję wzrost średnicy dla +W od Z1 do Z2. W oznacza kąt na stronę. Dla stosunku 1:16 liczę arctan(1/32). WE jest osobnym kątem wybiegu API. Gwint jest przekrojem okresowym, bez helisy. Cykl zakłada przygotowany stożek, prawidłowy otwór i najazd. Nie sprawdza pasowania ani pełnej normy API. D i GV są szkoleniowymi przybliżeniami. GV 2 i 3 korzystają z I zamiast firmowego obliczenia EPL. Brak pełnego modelu synchronizacji wrzeciona, zmiennego skoku i dosuwu bocznego.
- Dla DIN 76 dostępna jest tabela gwintu zewnętrznego. Nie modeluję tabeli podcięcia gwintu wewnętrznego. DIN 509 E/F wykorzystują dane tabelaryczne. F, H, K i U pokazują uproszczoną geometrię. Dla F i K próg dostępności przyjęty dla wąskiego przecinaka to szerokość do 1,5 mm i R do 0,2. Kształt oprawki i pełne przejście wokół ścianki wymagają niezależnej kontroli. Test resztki jest ostrzeżeniem szkoleniowym.
- Czoło jest reprezentowane przedziałami promieni usuniętymi do określonego Z. Ostrze zaokrąglone jest przybliżone pasami, profile skośne serią zagłębień. ICP osiowo wymaga monotonicznej zmiany X. Ruchy wcięcia plan, wykańczania i wycofania są uproszczone. H nie zmienia strategii wygładzania przejść. Nie wszystkie nastawy technologiczne, posuwy, czasy postoju, korekcje i opcje pulpitu są odwzorowane.
- 3D jest rzutem bryły obrotowej z przekrojem i uproszczonym uchwytem oraz narzędziem. Rysunek próbkowany ma mniejszą rozdzielczość niż pomiar 2D. Przeciąganie odświeża widok z ograniczeniem do ok. 13 obrazów na sekundę. Model jest przeliczany przy zmianie materiału, kąta lub widoku. Tego tempa nie należy traktować jako pomiaru wydajności na konkretnym sprzęcie.
- DIN PLUS pozostaje ćwiczeniowym edytorem i symulatorem segmentów. Brak konwersji do rzeczywistego smart.Turn, transmisji na maszynę oraz potwierdzenia składni na sterowaniu. 4110 i 620 mają wspólny silnik. Szczegóły wcześniejszych prób dotyczą wskazanych tam wersji.

## Wcześniejsze wersje

Testy wykonano 20 grudnia 2026 r. To program szkoleniowy. Nie przenoś wygenerowanych programów na tokarkę bez niezależnej kontroli.

## Import i CAD w wersji 1.1

- W odizolowanym systemie z bibliotekami Kali amd64, XFCE, emulowanym Core 2 Duo i ekranem 1280 × 800 uruchomiłem pliki z pakietu Debiana. Test `test/documents.py --installed` wybrał plik w prawdziwych oknach zapisu i otwarcia GTK. Sprawdził zgodność programu, pręta, konturu i T. Test `test/linux.py --installed` sprawdził też powrót do zapisu po zamknięciu.
- W Firefoksie ESR [próba przez ekran trenera](wyniki/zadanie-plik.png) objęła oba zadania próbne, osobne programy, podpowiedzi, duplikaty, uszkodzony plik i ocenę po obróbce. Skrypt test/files-ui.js przekazał pliki do pola wyboru programowo. Nie otwierałem w tej próbie okna systemowego Firefoksa.
- `node test/exchange.cjs` sprawdził konflikty C, N i T, odwołania, kopię i odrzucenie 27 uszkodzonych lub niedozwolonych danych bez zmiany zapisu. Oprócz tego przeszło 19 prób obliczeń, 14 lekcji 4110 z 766 krokami oraz 194 ruchy w przebiegu ciągłym.
- `.work/cad-venv/bin/python test/cad.py` sprawdza błędy wymiarów, łuki w obu kierunkach, powtórny odczyt STEP i kontrolę DXF. `node detal/przyklad.cjs detal/wyniki/Proba detal/wyniki/ProbaGwint` przelicza przykłady w silniku trenera. Dla wałka Ø40 × 80 z łukiem i Ø20 × 85 z M20×1,5 ocena przy R0 wyniosła 0,000 mm różnicy na średnicy po zaokrągleniu. Surowe pręty i warianty pogrubione o 0,3 mm zostały odrzucone. T6 R0,4 na pierwszym profilu zostawia 0,530 mm na średnicy przy Z−13. Są to przykłady niezależne od A i B.
- [Opis generatora](detal/README.md) wyjaśnia ograniczenia. STEP i DXF przedstawiają obwiednię bez gwintu. Raporty sprawdzenie.json leżą przy modelach. Brak próby w FreeCAD i na sterowaniu. [Odczyt A i B](ODCZYT.md) wymaga decyzji właściciela, dlatego nie wygenerowałem tych modeli ani zadań.
- APK 1.1 zbudowano z tym samym identyfikatorem i certyfikatem co 1.0, bez dodatkowych uprawnień. Okna systemowe Androida i zachowanie danych na fizycznym tablecie po aktualizacji pozostają niesprawdzone. W tej sesji nie było dostępu do urządzenia przez ADB.

## Co wyszło z obliczeń

Wszystkie trzy programy powstały w teście z pustych formularzy, przez klawisze aplikacji. Test powtórzono poza lekcjami, bez „Pokaż mi”. Przejścia zgrubne i wykańczające symulator wykonał bez zgłoszenia kolizji.

| Detal | Największa różnica na średnicy | Wynik |
|---|---:|---|
| Trzpień z R0,4 przy Z−70 | 0,015 mm | Zaliczone przy założeniu opisanym niżej |
| Trzpień z idealnie ostrym narożem | 0,800 mm | Niezaliczone przy Z−70 |
| Matryca | 0,013 mm | Zaliczone |
| Rolka kształtowa | poniżej 0,001 mm | Zaliczone |

**Odstępstwo od dosłownego rysunku trzpienia jest istotne.** Wewnętrzny narożnik u nasady stopnia Ø55/60 przy Z−70 pozostaje zaokrąglony przez T6. Przy samej ścianie w modelu jest Ø55,8 zamiast Ø55. W zadaniu F5 pozwala ocenić oba warianty. Domyślnie przyjmuję pozostawienie R0,4. Test z ostrym narożem celowo potwierdza odrzucenie detalu. Nie uzyskałem tolerancji 0,02 mm na całym dosłownym konturze tego wariantu. Nie zmieniałem geometrii ostrza, żeby wymusić zgodność.

- Po T1 model wykrył resztkę w podcięciu przy Z−26,958. Po T6 ostrzeżenie o resztce zniknęło. Na dnie przy Z−28 jest Ø13,700.
- Matryca przed zaokrągleniami daje X14,9944 Z−11,3952 oraz X4,8677 Z−4,5059. Na stronie 8.17 opisano wprowadzanie R2,5 przed R3,5. W aplikacji kolejność naroży biegnie od X95 Z−26, więc stosuję R1, R3,5, R2,5, R1 według rysunku 8.1 i opisu zadania.
- Rolka daje X54,2229 Z−9,5323. Po zaokrągleniu do trzech miejsc ekran pokazuje X54,223. Od podanej wartości X54,222 wynik różni się o 0,0009 mm.
- W przykładzie X40 Z0 → X40 Z−10 z R10, w środku drogi G2 daje Ø37,321, G3 daje Ø42,679. Kierunek odpowiada nożowi przed osią.
- Na fazie od X20 Z2 do X40 Z−8 dla Z−3 pomiar dał Ø30,9373 bez kompensacji i Ø30,0000 przy G42. Osobno sprawdzono G41 w przeciwnym kierunku oraz G3 z T6.
- Przy zmianie wymiaru nastawczego T1 o 0,1 mm na promień średnica wzrosła z 40 do 40,2. Dodanie DX +0,2 przywróciło Ø40.
- Dla każdego zadania ocena odrzuciła surowy pręt i profil testowy pogrubiony o 0,3 mm na średnicy w obrobionej części.

Są to wyniki numeryczne wirtualnego modelu. Wzorzec i planowanie korzystają z tego samego modułu geometrii. Niezależnie sprawdzono wybrane punkty, odcinki i promienie. Nie jest to pomiar na rzeczywistej tokarce.

## Linux i laptopy z małą ilością pamięci (wersja 1.0)

[Pakiet na pendrive](Trener4110-Linux.zip) zawiera instalator Debiana, jeden przenośny HTML oraz polskie instrukcje. [Widok 1280 × 800](wyniki/linux.png) przedstawia okno GTK w trybie pełnoekranowym. [Widok 1440 × 900](wyniki/linux-duzy.png) pokazuje rysunek po ukryciu klawiatury klawiszem F9.

- W odizolowanym środowisku testowym bez sieci użyłem jądra i bibliotek Kali amd64, QEMU z dwoma emulowanymi rdzeniami Core 2 Duo, 2560 MiB RAM, Xvfb i menedżera okien Xfwm. Pakiet zainstalowałem przez `dpkg -i` z dostępnymi zależnościami. Program uruchamiał zwykły użytkownik. W tym minimalnym systemie GTK zgłosiło brak obsługi jednej z ikon motywu. Okno i pulpit tokarki wyświetliły się poprawnie.
- W zainstalowanej aplikacji wybrałem C9, zamknąłem proces przez Ctrl+Q i ponownie uruchomiłem polecenie `trener4110`. Przykład DIN zapisał się w programie C9. Osobny test odtworzył program, kod, zmianę DX narzędzia T6, kontur i stan rozpoczętej lekcji z izolowanego pliku JSON.
- Przenośny HTML otworzyłem w Firefoksie ESR bez serwera i bez sieci. Test zbudowanego pliku w Node sprawdził działanie wszystkich 14 lekcji i 766 kroków z zastępczym interfejsem rysowania. Przejazd ciągły trzpienia obejmował zatrzymanie, wznowienie i zmiany narzędzi. Zakończył się po 194 ruchach i częściach ruchów z wynikiem 0,015 mm dla wariantu z R0,4.
- Silnik zachowuje krok 0,0005 mm. Przechowuje promienie toru w tablicy liczb 64-bitowych i udostępnia jej fragmenty kolejnym klatkom. Trzy końcowe tablice promieni zewnętrznych były identyczne bajt po bajcie z wynikiem poprzedniej wersji. W jednej próbie obejmującej trzy powtórzenia obliczeń wszystkich trzech detali szczytowe RSS procesu Node 24 z opcją `--max-old-space-size=96` wyniosło około 316 MiB przed zmianą i 166 MiB po zmianie. Pomiar obejmuje sam proces testowy bez GTK i przeglądarki.
- Debian i386 i fizyczny Dell D630 pozostają do sprawdzenia. Rozmiar pakietu i pomiary na Kali nie przesądzają o płynności pracy na laptopie. Wersja APK na tablecie pozostała bez zmian.

## Sprawdzenie aplikacji na tablecie (wersja 1.0)

- Na podłączonym M40Pro EEA z Androidem 11 i WebView 159 ekran poziomy miał 1920 × 1200 pikseli, 1097 × 686 jednostek CSS.
- W osobnym pakiecie testowym przeszedłem automatycznie 14 lekcji, łącznie 766 kroków. Naprzemiennie używałem podświetlonych klawiszy i „Pokaż mi”. Dodatkowy test zbudował trzy programy poza trybem nauki, wywołując przyciski pulpitu, w tym klawisze numeryczne odpowiadające polom menu.
- Przy kolejnych krokach test sprawdzał obecność podświetlenia i dostępność środka klawisza. Sprawdzał też rozmiar tekstu na przyciskach, paskach tytułu, wierszu stanu i w podpowiedzi. Nie wykazał przekroczeń w badanych widokach. Ekran sterowania się nie przewija. Długie listy i opisy przewijają się w swoich oknach. Układ nie był sprawdzany dla każdej możliwej długości własnych nazw i danych.
- Przebieg ciągły trzpienia przy posuwie początkowym 0%, zwiększeniu do 150%, przerwaniu STOP, wznowieniu i potwierdzaniu narzędzi zakończył się zaliczeniem. Symulacja wykonała 194 ruchy i części ruchów. W próbie klawiatury aplikacja obsłużyła zdarzenia F2, strzałki w dół, F1, cyfry i Enter.
- Po zatrzymaniu procesu i ponownym uruchomieniu pakietu testowego zachowały się program, kontur, DX narzędzia i postępy. Stan skrawanego pręta i aktualna klatka symulacji są tymczasowe.
- W końcowym przebiegu nie odnotowałem błędów JavaScript. Sprawdziłem podpis APK i listę uprawnień, zainstalowałem aplikację docelową, otworzyłem ją i wykonałem dotknięcia przez ADB. Usunąłem tylko własny pakiet testowy. APK nie żąda uprawnienia INTERNET. WebView blokuje połączenia sieciowe.
- Test lokalnego pliku w komputerowym Chromium pozostał **niesprawdzony**. W środowisku roboczym start przeglądarki kończył się błędem systemowym „Operation not permitted”, a instalacja Playwright nie miała sterownika. Te same pliki HTML, CSS i JS uruchomiłem na Androidzie z adresu `file:///android_asset/index.html`. Nie korzystałem z serwera.
- Nie sprawdziłem na maszynie sprzętowego pulpitu, pełnej składni NC, wyników obróbki, cyklu PLC ani zachowania konkretnej wersji polskiej.

[Log testów modelu](wyniki/obliczenia.txt) · [Log z tabletu](wyniki/tablet.txt) · [Pulpit](wyniki/pulpit.png) · [Rolka](wyniki/rolka.png) · [Lekcja](wyniki/lekcja.png)

## Zakres i uproszczenia

1. **Geometria ICP.** Obliczenia wykonuję w Z i promieniu. Edytor obsługuje osiem kierunków, kąt i długość, łuki R oraz I/K, styczność do poprzedniego elementu, fazki, zaokrąglenia, podcięcie, odwracanie i kopiowanie. Rozwiązywanie niepełnych elementów obejmuje układy z ćwiczeń oraz proste przecięcia. Nie jest to ogólny układ równań dla dowolnej liczby niewiadomych. Łuk o zadanym środku używa I jako średnicy. Początek wprowadza się w osobnym formularzu.
2. **Materiał.** Dla kolejnych przekrojów co 0,0005 mm w Z zapamiętuję promień zewnętrzny i wewnętrzny. Każdy ruch odejmuje obwiednię krawędzi. Promień i kąty płytki określają dostęp od strony ostrza. Dla rowka uwzględniam szerokość i dwa zaokrąglenia. Dla wiercenia stosuję stożek wierzchołkowy. Wytaczak obrabia ściankę od środka. To przybliżenie czynnej krawędzi, bez bryły oprawki, rewolweru, ugięć, bicia i zużywania narzędzia. Nie odtworzy kilku rozłącznych warstw materiału w tym samym Z.
3. **Cykle i kolizje.** Drogi generuje własny algorytm, nie firmware sterowania. Przy konturach do Z0 dodaję zebranie naddatku czoła. W przykładach B = 20, J = 1, punkt zmiany X150 Z50, limit 2000 obr/min. Monitorowana jest strefa Z, uproszczona bryła uchwytu i wejście biegiem szybkim w materiał. Wycofania po skrawaniu są uproszczone. Model nie wykrywa wszystkich możliwych kolizji ani każdego błędu technologicznego. Prędkość animacji służy obserwacji, nie prognozuje czasu wykonania.
4. **Gwint.** Nacinam przekrój okresowy zależny od skoku, głębokości i kąta T8. To przybliżenie bez pełnej helisy 3D i bez sprawdzania tolerancji sprawdzianem. Na 7.27 występuje zapis 600 m/min. Przyjąłem 600 obr/min zgodnie z 4.12 i 5.14. Override nie przelicza skoku. Podcięcie DIN 76 przy FP 1,5 ma domyślnie różnicę średnic 2,3, R0,8, długość 3,5 × FP i 30°. Poza tym przypadkiem domyślne wartości są przybliżone. Można je wpisać ręcznie.
5. **Pulpit i pomiar.** Pozycje menu oparto na ekranach podręcznika. Część funkcji ma skróty, zmienione rozmieszczenie i dodatkowe podpisy. Symulowane napędy, referencje i potwierdzenia nie komunikują się z PLC. T1, T2, T6, T8, T10 są dostępne od początku. T12 i T14 to dodatkowe przykłady szkoleniowe. Wirtualna długość wzorcowa ma X92 i Z62 dla wszystkich narzędzi. Błąd nastawy względem niej zmienia wynik. W lekcjach pomiarów część narzędzi zaczyna już przy punkcie dotyku. Trener nie weryfikuje prawdziwego kontaktu ani poprawności każdej procedury pomiarowej.
6. **DIN ćwiczeniowy.** Dostępne są G0–G3, G14, G20, G26, G32/G33, G40–G42, G71, G80, G810, G820, G890, G95–G97, opisy segmentów i odwołania NS/NE. G20 opisuje półwyrób. G80 kończy kontur wpisany po cyklu. Przy NS/NE pierwszy wiersz ustala początek. G32/G33 korzystają z tego samego uproszczonego gwintowania. Przy G71 wybierz T12, przy gwincie T8. Kompensacja prostych i łuków nie rozwiązuje wszystkich połączeń sąsiednich bloków. Kontrola składni wskazuje numer wiersza, lecz nie obejmuje pełnej semantyki programów, makr, tabel rewolweru ani funkcji M. Edytor nie jest postprocesorem. Brak transmisji do maszyny.
7. **Nauka.** Lekcje obejmują tematy rozdziałów 1–11 oraz podstawy DIN. Weryfikują sekwencje klawiszy i pola ćwiczeń. Nie odtwarzają dosłownie każdej strony, każdego wariantu PLC i wszystkich alternatywnych poprawnych metod. Przy zadaniach samodzielnych ocena porównuje materiał z profilem, bez wymagania konkretnej sekwencji klawiszy.

## Źródła i rozbieżności

Głównym źródłem był przekazany plik `aecb34.pdf`, *User Training MANUALplus 4110*, 507 807-xx, 9/2004, 164 strony. Odsyłacze w lekcjach używają oznaczeń ze stopek, np. 7.16. Rysunki, symbole i opisy aplikacji opracowałem samodzielnie.

Wzór segmentów programu i nazwy funkcji sprawdziłem w [polskim podręczniku HEIDENHAIN dla MANUALplus 620, s. 196 i dalsze](https://content.heidenhain.de/doku/dp_mp620/pdf/smart/68894x-04/1118606-P1.pdf#page=196). [Opis konwersji programów poprzednich sterowań, s. 189](https://content.heidenhain.de/doku/dp_mp620/pdf/smart/54843x02/685556-24.pdf#page=189) wskazuje m.in. różnice w zapisie konturów i wywołaniu narzędzi. Nie potwierdziłem polskich opisów klawiszy ani składni DIN dla konkretnej 4110. Dla podcięcia porównałem średnicę i promień z [zestawieniem DIN 76-1](https://zencnc.com/fachwissen/gewindefreistich/). Nie jest to tabela parametrów firmware 4110.

## Jak odtworzyć próby

- `node test/check.js` wykonuje 19 testów obliczeń. Korzysta wyłącznie z modułów projektu i Node.
- `python3 linux/build.py` tworzy HTML, pakiet .deb i archiwum ZIP. Wymaga Pythona 3 oraz dpkg-deb.
- `node --max-old-space-size=64 test/lessons.cjs` sprawdza lekcje, oceny i przebieg ciągły w wygenerowanym pliku.
- `/usr/bin/python3 test/linux.py` otwiera okno w sesji graficznej i sprawdza zapis w osobnym katalogu. Z opcją `--installed` korzysta z zainstalowanego pakietu.
- `./build.sh` buduje i podpisuje lokalne APK. Użyłem JDK 21, Android SDK 35, build-tools 35.0.0 i zip. Skrypt domyślnie szuka SDK w katalogu Android/Sdk użytkownika. Klucz lokalnego podpisu testowego pozostaje w `.work/trainer.jks`. Nie udostępniaj go publicznie. Archiwum źródłowe nie zawiera klucza. Nowy klucz nie podpisze aktualizacji istniejącej instalacji.
- `./build.sh test` tworzy `.work/test.apk` z inną nazwą pakietu. Po instalacji uruchom „Trener Test” i odczytaj `adb logcat -d -s TrenerTest:I`. Po zakończeniu uruchom proces ponownie dla testu trwałości. Automatyczny scenariusz zmienia dane wyłącznie w pakiecie testowym.
- `node test/browser.js` jest dodatkową próbą dla komputera z Chromium w /usr/bin/chromium. Nie wliczam jej do zaliczonych testów.

## W czym możesz pomóc

Najbardziej przydadzą się zdjęcia polskiego pulpitu, ekranu Nauczenie i menu ICP, wersja NC i przykładowy sprawdzony wydruk DIN bez danych zakładu. Dla trzpienia przyda się informacja, czy na końcowym stopniu dopuszczasz naturalny promień płytki. Dla podcięcia pomocny będzie widok parametrów, które 4110 wylicza przy FP 1,5.
