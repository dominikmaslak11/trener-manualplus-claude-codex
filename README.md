# Trener MANUALplus 4110 i 620 · Claude i Codex

Dwa niezależne symulatory do nauki programowania tokarek ze sterowaniem HEIDENHAIN MANUALplus 4110 i 620.
Oba powstały z tego samego zadania: jeden napisał Claude, drugi Codex. Działają bez internetu.

## Co gdzie jest
| Katalog | Zawartość |
|---|---|
| [`claude/`](claude/) | wersja Claude'a 1.3.2: przeglądarka, Android, Linux, testy ([opis](claude/README.md)) |
| [`codex/`](codex/) | wersja Codexa 1.2.2: Linux (WebKitGTK, pakiet DEB), Android, wersja przenośna ([opis](codex/README.md)) |
| [`launcher/`](launcher/) | ekran wyboru symulatora dla komputera z Linuksem |
| [`apk/claude/`](apk/claude/) | aplikacja Claude'a na Androida |
| [`apk/codex/`](apk/codex/) | aplikacja Codexa na Androida |
| [`wydania/`](wydania/) | wszystkie pliki wydań obu wersji z sumami SHA-256 |

Historia obu projektów jest zachowana: commity z `claude/` i `codex/` pochodzą z ich własnych repozytoriów.

## Do pobrania
| Plik | Wersja | Dla kogo |
|---|---|---|
| [`apk/claude/Trener-MANUALplus-1.3.2-Android.apk`](apk/claude/Trener-MANUALplus-1.3.2-Android.apk) | Claude 1.3.2 | Android 8 lub nowszy |
| [`apk/codex/Trener4110-1.2-Android.apk`](apk/codex/Trener4110-1.2-Android.apk) | Codex 1.2 | Android |
| [`wydania/claude/1.3.2/Trener-MANUALplus-1.3.2-komputer.zip`](wydania/claude/1.3.2/Trener-MANUALplus-1.3.2-komputer.zip) | Claude 1.3.2 | Windows, macOS, Linux: rozpakuj i otwórz `index.html` |
| [`wydania/codex/1.2.2/trener4110_1.2.2_all.deb`](wydania/codex/1.2.2/trener4110_1.2.2_all.deb) | Codex 1.2.2 | Debian z GTK 3 i WebKitGTK 4.1 |
| [`wydania/codex/1.2.2/Trener4110-Linux.zip`](wydania/codex/1.2.2/Trener4110-Linux.zip) | Codex 1.2.2 | wersja przenośna z instrukcją i ćwiczeniami |
| [`wydania/codex/1.2.2/Trener4110-Linux.html`](wydania/codex/1.2.2/Trener4110-Linux.html) | Codex 1.2.2 | sam plik HTML do otwarcia w przeglądarce |

Te same pliki są też w zakładce *Releases*. Obie aplikacje na Androida mają różne nazwy pakietów, więc można mieć je jednocześnie.

## Ekran wyboru (launcher)
Na komputerze z Linuksem pokazuje na starcie dwa kafelki: symulator Claude'a z katalogu `claude/app` i symulator Codexa, czyli polecenie `trener4110` z pakietu DEB.
Bez zainstalowanego pakietu Codexa jego kafelek jest nieaktywny. Alt+F4 w symulatorze wraca do wyboru, „Pulpit” zamyka ekran wyboru.

`launcher/instaluj.sh` jest przygotowany pod jedno stanowisko do nauki. Potrzebuje XFCE, LightDM, Chromium, Pythona 3 i sudo.
**Ustawia automatyczne logowanie bez hasła** oraz start ekranu wyboru po zalogowaniu. Przycisk „Wyłącz komputer” działa, gdy użytkownik może bez hasła wykonać `sudo systemctl poweroff`.
Automatyczne logowanie cofa usunięcie `/etc/lightdm/lightdm.conf.d/50-trener-autologin.conf`. Na zwykłym komputerze wystarczy uruchomić `launcher/trener.py`.

---
Program służy wyłącznie do nauki. Nie jest produktem firmy HEIDENHAIN i nie jest z nią powiązany.
HEIDENHAIN i MANUALplus to nazwy należące do ich właściciela. Każdy program przed uruchomieniem na obrabiarce sprawdź samodzielnie.
