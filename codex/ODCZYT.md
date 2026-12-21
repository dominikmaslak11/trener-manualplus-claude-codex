# Odczyt rysunków A i B

**Status obu rysunków — czekają na zatwierdzenie.** Odczytałem napisy i linie odniesienia z dostarczonych zdjęć. Wymiary pochodzą z oznaczeń, tekstu kursu lub jawnych obliczeń. Nie przeliczałem pikseli na milimetry. Oś Z biegnie od prawego czoła w lewo ze znakiem minus. X w tabelach oznacza średnicę.

## A · gwint zewnętrzny

| Wielkość | Odczyt i źródło |
|---|---|
| Długość całkowita | 70 mm na rysunku |
| Średnica | 32 mm na rysunku. Zewnętrzny gwint i pole X0 w tabeli wskazują na Ø32 |
| Długość pola gwintu | 14 mm od prawego końca. Na s. 13 Z0 = 0 i Z1 = −14 |
| Pozostała długość | 70 − 14 = 56 mm przed ewentualnym dodaniem rowka |
| Gwint | Na szkicu M32×1. Tabela na s. 12 zawiera M10 i P = 1,500 mm/obr. Na s. 13 widnieje też H1 = 0,920 mm |

**Sprzeczność wymaga decyzji.** Dojazd X32 Z2 jest zgodny z gabarytem. Wartość H1 jest bliska 0,61343 × 1,5 w uproszczonym modelu trenera. Nie rozstrzyga to wyboru gwintu. Nie łączę M32×1 ze skokiem 1,5. Źródła to [rysunek i tabela, s. 12](https://vemu.org/uploads/lecture_notes/28_02_2023_596358845.pdf#page=12) oraz [dalsze parametry, s. 13](https://vemu.org/uploads/lecture_notes/28_02_2023_596358845.pdf#page=13).

Brakuje oznaczenia fazki wejściowej, geometrii wybiegu i podcięcia, tolerancji, klasy gwintu, wymiaru materiału przed obróbką i sposobu mocowania. Nie wiadomo też, czy 14 mm ma oznaczać długość pełnego zarysu. Z samego szkicu nie wynika dobrana głębokość skrawania.

**Wariant do potwierdzenia** w [opisie A](detal/opisy/A.json) przyjmuje M32×1, czoło Z0 i zakończenie cyklu w Z−14. Propozycja szkoleniowa dodaje fazę 1×45° oraz prostokątny rowek Ø30 w zakresie Z−14…−16. Odcinek pełnej średnicy po lewej ma wtedy 54 mm. Pole o pełnym zarysie po odjęciu fazy nie ma 14 mm. To dodatkowe założenia do symulacji, bez deklaracji zgodności z normą podcięć. Pręt Ø32 × 70, K0, chwyt 20 mm. Obwiednia STEP i DXF bez linii śrubowej, w zadaniu oddzielna ocena przekroju gwintu.

## B · profil z łukiem

[Rysunek na s. 10](https://vemu.org/uploads/lecture_notes/28_02_2023_596358845.pdf#page=10) podaje Ø18, Ø20, Ø24, Ø32, R4, długość 70 i łańcuch odcinków. Tekst na tej stronie opisuje operację i dojazd. Dopiero [podprogram na s. 11](https://vemu.org/uploads/lecture_notes/28_02_2023_596358845.pdf#page=11) pozwala sprawdzić współrzędne oraz kierunek łuku.

| Od prawej | Długość osiowa w mm | X na końcu | Z na końcu |
|---|---:|---:|---:|
| Czoło | — | 18 | 0 |
| Stożek | 5 | 20 | −5 |
| Walec | 12 | 20 | −17 |
| Łuk G3 R4 | 4 | 24 | −21 |
| Walec | 10 | 24 | −31 |
| Stożek | 8 | 32 | −39 |
| Lewy odcinek | 31 z różnicy | 32 | −70 |

Długości dają 5 + 12 + 4 + 10 + 8 = 39 mm. Pozostałe 70 − 39 = 31 mm wynikają z obliczeń. Tekst programu kończy profil na Z−39. Nie podaje osobnego ruchu na ostatnich 31 mm.

**Wątpliwość przy R4.** W układzie Z i promienia cięciwa ma długość √(4² + 2²) = 4,4721 mm. R4 jest możliwy. W konwencji trenera krótki G3 przez te końce ma środek Z−20,48324 i promień położenia 8,03352. Maksimum średnicy wynosi około 24,067 mm. Oznacza to lokalne wyjście o 0,067 mm ponad Ø24, większe niż próg oceny 0,02 mm. Pojedynczy łuk nie połączy obu równoległych walców stycznie w tych punktach. Nie koryguję końców ani promienia na podstawie wyglądu kreski.

[Opis B](detal/opisy/B.json) przedstawia wariant z podprogramu. Do potwierdzenia pozostają łuk i jego niestyczne połączenia, pozostawienie lewych 31 mm, pręt Ø32 × 70, K0 i chwyt 20 mm. Nie podano tolerancji, chropowatości i mocowania. Próg 0,02 mm jest regułą ćwiczenia.

## Jak odczytać następny szkic

1. **Rysunek poufny** pozostaw w zakładzie. Jeśli firma nie zezwala na wysłanie zdjęcia, przepisz oznaczenia ręcznie do kopii opisu JSON. Program lokalny nie wymaga sieci ani płatnego API. Kosztem jest czas przepisywania i sprawdzania. Do listy `pytania` wpisz każde niepewne, brakujące lub sprzeczne oznaczenie.
2. **Rysunek dopuszczony do udostępnienia** można dołączyć tutaj. Mogę odczytać oznaczenia i zestawić je z tekstem, tak jak powyżej. Zdjęcie trafia do usługi obsługującej rozmowę. Ten wariant nie korzysta z osobnego klucza API w trenerze. Opłaty zależą od używanego planu.
3. **Automatyzacja przez zewnętrzne API** może przyspieszyć pracę przy wielu szkicach. Wymaga zgody na przekazanie dokumentacji, kontroli zasad przechowywania i rozliczenia za użycie według taryfy dostawcy. Wynik nadal wymaga weryfikacji. Nie podłączyłem żadnego API. W razie przyszłej integracji klucz należy trzymać poza kodem.
4. Zdjęcie zrób prostopadle, z czytelnymi liczbami, strzałkami i całą ramką wymiarową. Nieczytelną cyfrę zweryfikuj na oryginale. Jeżeli dwóch liczb nie da się pogodzić, zostaw otwarte pytanie zamiast uśredniać.
5. [Narzędzie lokalne](detal/README.md) blokuje generowanie przy otwartych pytaniach. Zmiana treści pliku zmienia kod potwierdzenia. Rozwiązanie przykładowe jest oddzielne od zadania.
