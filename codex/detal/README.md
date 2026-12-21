# Od wymiarów do zadania

Gotowe ćwiczenia w katalogach **wyniki/Proba** i **wyniki/ProbaGwint** wystarczy otworzyć w trenerze. Wybierz 4110, potem Menu → Pliki → Importuj plik i wskaż **zadanie.json**. Osobno leży rozwiązanie **przyklad-program.json**. Nie uruchamiaj go na tokarce. Model STEP można obejrzeć w programie CAD.

## Kolejny rysunek

1. Zapisz odczyt na wzór opisy/Proba.json. Zaczynasz od prawego czoła Z0. X jest średnicą, L długością kolejnego odcinka w lewo. Przy łuku podaj G i R. Lista pytań blokuje tworzenie modelu. Nie wyznaczaj liczb ze skali zdjęcia.
2. Dla A i B najpierw przeczytaj [analizę](../ODCZYT.md). Wersje robocze zawierają propozycje, które można zmienić. Nie zatwierdzaj niepewnych wymiarów.
3. Na tym komputerze w katalogu chatgpt uruchom np. `.work/cad-venv/bin/python detal/odczyt.py A`. Zamiast A można podać B. Sprawdź każdy wymiar. Odpowiedź „nie” przerywa pracę bez zapisu. Dopiero po odpowiedziach „tak” i wpisaniu słowa **ZATWIERDZAM** powstaje nowy katalog. Na końcu możesz zamówić osobny przykład szkoleniowy.
4. Dla własnego pliku bez otwartych pytań polecenie `.work/cad-venv/bin/python detal/detal.py plik.json` sprawdza treść. Dopiero po sprawdzeniu powtórz z opcjami `--zatwierdz KOD --wynik NOWY_KATALOG`. Kod wiąże decyzję z konkretną treścią. Zmiana pliku wymaga ponownego potwierdzenia.

Generator wymaga osobnego komputera z Pythonem 3, g++ i bibliotekami Open CASCADE Draw. Użyłem wersji 7.9 na Kali, w tym TKDraw, TKTopTest i TKXSDRAWSTEP. Mostek occt.cpp zależy od wersji tych bibliotek. Środowisko Pythona tworzy się przez `python3 -m venv --without-pip .work/cad-venv`. Wystarcza biblioteka standardowa. Przykład wymaga dodatkowo Node i źródeł trenera. Nic nie jest przesyłane do sieci.

## Co sprawdzamy

STEP przedstawia bryłę obrotową bez helisy. Po ponownym odczycie w drugim procesie sprawdzane są poprawność pojedynczej bryły, gabaryty, punkty profilu i objętość w porównaniu z całkowaniem przekroju. Gwint zewnętrzny jest informacją zadania, ocenianą w symulatorze. Przykłady zakładają idealnie ostre ostrza R0.

DXF w mm ma jeden otwarty kontur na warstwie KONTUR. Oś pozioma to Z, pionowa to promień X/2. Plik zawiera tylko LINE i ARC, od prawej do lewej, bez wymiarowania. Po zapisie sprawdzam ciągłość i przebieg elementów. Dla przeciwnie skierowanego łuku używam odwróconej normalnej. Zobacz [opis importu 620, s. 19](https://www.heidenhain.us/wp-content/uploads/2022/07/PR_MANUALplus_620_ID1082181_en.pdf#page=19) i [opis ARC firmy Autodesk](https://help.autodesk.com/cloudhelp/2020/ENU/AutoCAD-DXF/files/GUID-0B14D8F1-0EBA-44BF-9108-57D8CE614BC8.htm). Nie przeprowadzono importu na sterowaniu ani otwarcia w FreeCAD.
