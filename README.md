# Trener MANUALplus 4110 i 620

Symulator do nauki programowania tokarek ze sterowaniem HEIDENHAIN MANUALplus 4110 i MANUALplus 620.
Działa bez internetu. To pomoc do nauki, a nie oprogramowanie Heidenhain.

## Do pobrania (wersja 1.3.2)
- **Android:** [`wydania/1.3.2/Trener-MANUALplus-1.3.2-Android.apk`](wydania/1.3.2/Trener-MANUALplus-1.3.2-Android.apk), Android 8 lub nowszy.
- **Komputer (Windows, macOS, Linux):** [`wydania/1.3.2/Trener-MANUALplus-1.3.2-komputer.zip`](wydania/1.3.2/Trener-MANUALplus-1.3.2-komputer.zip). Rozpakuj i otwórz `index.html` w przeglądarce.
- Sumy kontrolne: [`wydania/1.3.2/SHA256SUMS.txt`](wydania/1.3.2/SHA256SUMS.txt). Te same pliki są też w zakładce *Releases*.

## Uruchomienie
- **Tablet / telefon:** ikona „Trener MANUALplus” (plik `MANUALplus4110.apk`).
- **Komputer:** otwórz `app/index.html` w Chrome/Chromium.
  F1–F8 = softkeys, cyfry, strzałki, Enter = ENT, PgUp/PgDn = STRONA, Esc = MENU (620: ESC), Tab = TRYB.
- **Wybór tokarki:** przy pierwszym uruchomieniu, potem Nauka → Tokarka albo Organizacja → 1. Każda tokarka ma osobne programy, narzędzia i postępy.

## Komputer z Linuksem (katalog linux/)

Potrzebne: XFCE, LightDM, Chromium, Python 3 i sudo bez hasła na `systemctl poweroff`. `linux/instaluj.sh` ustawia autologowanie i symulator w autostarcie.
Na starcie pojawia się wybór symulatora: ten albo drugi, dostępny jako polecenie `trener4110` (bez niego kafelek jest nieaktywny).
Softkey „Wyłączyć” / „OFF” wyłącza wtedy komputer. Alt+F4 w symulatorze wraca do wyboru, a „Pulpit” zamyka program. Autologowanie cofa usunięcie `/etc/lightdm/lightdm.conf.d/50-trener-autologin.conf`.

## Co jest w środku
- Sterowanie: Nauczenie, cykle, edytor ICP, narzędzia i pomiar, strefa ochronna, grafika, przebieg programu, DIN.
- **Widok detalu z boku albo w 3D** (przycisk 2D/3D, na obu tokarkach): bryła z wyciętą ćwiartką. Po powiększeniu obraca się palcem. Średnicę mierzy się w widoku 2D.
- **Nauka:** 13 lekcji dla 4110 i 15 dla 620, 6 zadań z oceną detalu, ściąga z tabelą różnic 4110 ↔ 620, quiz.

## MANUALplus 620 (według instrukcji 1079948-PA, NC-Software 548431-18)
- Cztery tryby: Maszyna, smart.Turn, Edytor narzędzi, Organizacja. Klawisze trybów, ESC, INS, CE.
- Cykle zwykłe i rozszerzone (A, W, R, B1, B2), pojedyncze przejścia bez i z biegiem powrotnym, obróbka kołowa, fazka, zaokrąglenie,
  wcięcie wzdłuż, cykle równoległe do konturu, rowki z Qn/DX/DZ, gwint z GV, parametry H, G14, G47.
- **Czoło:** Przeciecie osiowo (zwykłe i rozszerzone), ICP osiowo, Wciecie plan. Narzędzie: T11, przecinak czołowy.
- **Gwinty:** stożkowy i API, zewnętrzne i wewnętrzne (T8, T9), stożek z X1/X2 albo z kąta W, wybieg GK lub WE.
- **Podcięcia:** DIN 76, DIN 509 E i F (wymiary z tabel norm, str. 789–790), formy H, K, U. Do F i K potrzebny jest nóż neutralny (T3).
- Nóż podjeżdża z prawej od dołu, X rośnie w dół. Suport za osią (X w górę): Organizacja → 6.
- Organizacja → 5 przenosi programy ze strony 4110 na 620 (w symulatorze).
- **Uproszczenia:** nóż do gwintów ma zawsze 60°; przerwa EZ nie jest odliczana; Wciecie plan liczy tylko od zewnątrz do osi; w gwintach nie ma GH, A, R, E;
  Pr.cykli → DIN rozpisuje cykle czołowe i podcięcia na ruchy G0/G1. Znak kąta W: plus = średnica rośnie od Z1 do Z2 (instrukcja tego nie podaje, sprawdź na maszynie).
- **Nie ma:** trybu Units w smart.Turn, toczenia poprzecznego, osi C i frezowania, cyklu DIN, banku danych technologicznych.

## Import i eksport (zakładka Organizacja)
- **8 Eksport progr.**: bieżący program razem z konturami ICP i narzędziami.
- **4 Kopia wszystk.**: wszystkie własne programy (1–900), kontury, DIN, narzędzia i zadania.
- **9 Import**: wczytuje plik `*.mp4110.json` lub `*.mp620.json`. Na 620 plik z 4110 jest przeliczany na cykle 620, w drugą stronę programów nie da się wczytać. Niczego nie nadpisuje: zajęty numer dostaje wolny. Zadania z pliku trafiają do Nauka → Zadania.
- To format symulatora. **Prawdziwe sterowanie 4110 ani 620 go nie wczyta.**

## Ograniczenia
- Podręcznik `aecb34.pdf` nie uczy programowania DIN. Składnia DIN pochodzi z instrukcji 620 (smart.Turn/DIN PLUS),
  na 4110 szczegóły mogą się różnić. **Programu z symulatora nie przenoś na maszynę bez sprawdzenia.**
- Polskie napisy są tłumaczeniem wg terminologii 620 i mogą się różnić od napisów na maszynie.
- Nie ma: frezowania/osi C, przecinania osiowego na 4110 (na 620 jest), toczenia poprzecznego, wpisu przyrostowego/biegunowego, półwyrobu ICP.

## Dla rozwijających
- Budowa APK: `android/build.sh` · testy: `node testy/test.js`, `node testy/test620.js`, `node testy/test620x.js`,
  `node testy/ui_test.mjs <katalog zrzutów> 0 kl,nt,...` (dla 620 przed poleceniem `CTL=620`)

## Skąd to się wzięło
- `PROMPT.md`: opis zadania przygotowany po powstaniu tej wersji, dla innych modeli AI (do porównania).
- Podręcznika `aecb34.pdf` („User Training MANUALplus 4110”, HEIDENHAIN) nie ma w repozytorium, bo jest chroniony prawem autorskim.
- HEIDENHAIN i MANUALplus to nazwy należące do ich właściciela. Projekt nie jest z nim powiązany.
