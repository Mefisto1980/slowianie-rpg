# Słowianie RPG — system Foundry VTT

Nieoficjalny pakiet systemowy Foundry VTT z kartą postaci i obsługą testu zwyczajnego. System nie zawiera tekstów, tabel ani ilustracji z podręcznika.

## Funkcje

- karta postaci z polami pochodzenia, miejsca urodzenia, bóstwa opiekuńczego i profesji,
- dwukolumnowy, czarno-biały układ karty inspirowany drukowanymi formularzami,
- pole na przekleństwo oraz listę talentów z osobną nazwą i opisem,
- kompendia świata na talenty i wyposażenie; wpisy można przeciągać na kartę postaci,
- wyposażenie z ilością, ciężarem, ceną/wartością i opisem,
- pięć atrybutów: Krzepa, Zręczność, Duch, Umysł i Zmysły,
- dodawanie własnych umiejętności oraz przypisywanie ich do atrybutów,
- rzut gracza `2k6 + atrybut + umiejętność + premia`,
- rzut MG `2k6 + kara` (wartość początkowa kary: 6),
- porównanie wyników; remis rozstrzygany na korzyść gracza,
- wynik obu rzutów i rozstrzygnięcie publikowane na czacie Foundry.

## Instalacja

1. Utwórz folder `Data/systems/slowianie-rpg` w katalogu danych Foundry VTT.
2. Skopiuj do niego `system.json` oraz foldery `lang`, `scripts`, `styles` i `templates`.
3. Nie kopiuj podręcznika PDF do pakietu systemu — nie jest wymagany do działania.
4. Uruchom ponownie Foundry (lub odśwież listę systemów) i utwórz świat, wybierając **Słowianie RPG — karta postaci i testy**.
5. W świecie utwórz aktora typu **Postać**. Umiejętności dodasz przyciskiem **Dodaj** na karcie.
6. Po uruchomieniu świata jako MG system utworzy kompendia **Słowianie RPG — Talenty** i **Słowianie RPG — Wyposażenie**.

Pakiet deklaruje i weryfikuje zgodność z Foundry VTT 14. Karta korzysta z ApplicationV2 (`ActorSheetV2`), systemowych Data Models i `DocumentSheetConfig`. Nie zawiera zależności npm.

Okno karty można zmieniać za pomocą uchwytu rozmiaru; układ pól dostosowuje się do szerokości karty. Zawartość karty przewija się w pionie lub poziomie, gdy nie mieści się w oknie.

## Test

Na karcie wybierz umiejętność i kliknij **Rzuć**. Premię gracza i karę MG można zmienić przed testem. Atrybut i wartość umiejętności są edytowane bezpośrednio na karcie. Dodawaj talenty przyciskiem **Dodaj talent** i wpisuj dla każdego nazwę oraz opis. Przekleństwo i talenty nie modyfikują rzutów automatycznie.

Jeśli postać ma talenty zapisane wcześniej jako wielowierszowa lista, pozostają widoczne na karcie pod nową listą. Można je przepisać do osobnych wpisów, a następnie usunąć starą listę.

Treść, której nie ma w pakiecie, należy wprowadzać samodzielnie. Projekt nie importuje ani nie przetwarza podręcznika PDF.

## Kompendia i wyposażenie

Kompendia są tworzone puste. Dodaj do nich własne przedmioty typu **Talent** lub **Wyposażenie**, a następnie przeciągnij je z kompendium na kartę postaci. Wyposażenie na karcie można edytować i usuwać; jego cena/wartość jest polem tekstowym, aby można było użyć własnego systemu waluty.

## Instalacja przez manifest

W instalatorze systemów Foundry wklej adres manifestu:
`https://raw.githubusercontent.com/zygmuntdanczuk-jpg/slowianie-rpg/main/system.json`
