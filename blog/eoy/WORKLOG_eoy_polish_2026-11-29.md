# EOY polish — worklog

Stand: 29. November 2026

Diese Datei begleitet die laufende Politur. Jeder Punkt wird erst abgehakt,
wenn er in DE und EN geprüft ist. Die offizielle Todo-Liste liegt zusätzlich in
opencode.

## Abnahmekriterien

- [x] Glitch-Tokens: „_SolidGoldMagikarp ein Token · führendes Leerzeichen“
      ist weg; der frei gewordene Raum macht den unteren Bereich größer, ohne
      Überlauf.
- [x] Glitch-Tokens: „Noch ein realer Prompt“ ist aus dem linken Fenster weg; das zweite Beispiel (`TheNitromeFan` → `182`) bleibt ohne Label erhalten.
- [x] Wörterkarte: Bei „Weiter“ fährt ein virtueller Zeiger drei Orte an,
      schnell, weich und natürlich; danach geht es weiter. Manueller Hover
      deaktiviert den Auto-Lauf und gilt als erledigt.
- [x] Zustände: echte Vektordaten statt reiner Schemazahlen; Vektor horizontal
      scrollbar; optionaler Pmatrix-Umschalter; mindestens 200 × 200 px,
      möglichst vollständig im Screen.
- [x] Halluzinationen: „Weiter“ auf der ersten Folie hängt nicht mehr zwischen
      Gedächtnis und RAG; die Prüfkette (Gegenprüfung, Selbstkonsistenz,
      Aktualität, Zitat) ist als dauerhaftes zweites Fenster sichtbar und klar
      als menschlich/extern verantwortlich markiert.
- [x] fθ(x) lernt aus Daten: Loss-Kurve fällt mit jedem Trainingsschritt.
- [x] Architektur/Funktion: „Weiter“ zeigt alle drei Buttons nacheinander;
      `___` ist aus `fθ("…")` entfernt; `fθ` steht links, `P(nächstes Token)`
      rechts, der Satz bleibt einzeilig. Der Corpus-Prompt endet auf `in`,
      Frankreich ist das nächste Token.
- [x] Gefahren: Karte 03 (Red-Teaming/Evals) behält ihre Maximalgröße beim
      Weiterklicken; nur der Text wechselt.
- [x] Grenzen: immersiver, ruhiger, weniger verschachtelt; Spaß beim Ansehen
      und Arbeiten.
- [x] DE/EN geprüft; `node --check`, `js_validator.py`, `git diff --check`,
      Headless ohne Console-Fehler.

## Arbeitsprotokoll

### Ausgangszustand

- `demos/glitchtokens.js`: Token-Metazeile und linker Zusatz-Prompt vorhanden.
- `demos/meadow.js`: Zeiger folgt nur manuell; kein Auto-Lauf bei Next.
- `demos/worldmodel.js`: Vektorwerte teils aus `hash()`, also schematisch;
  keine Pmatrix-Umschaltung im sichtbaren Bereich.
- `demos/hallucinationtypes.js`: erster Next-Lauf wechselt nur Memory/RAG.
- `demos/fx.js`: drei Trainingsbuttons, aber „Weiter“ springt direkt weiter;
  `___` im Satz; `fθ` als kompakte Karte.
- `demos/riskmap.js`: Karte 03 wechselt Größe mit dem Detailtext.
- `demos/limitslab.js`: Prüfstand funktional, wirkt aber wie eine lange
  Erklärseite.

### Fortschritt

- [x] Worklog angelegt.
- [x] Glitch-Tokens: Label und linkes Zusatz-Label entfernt, zweites Beispiel zurück, Vektor größer, kurze Screens kompakt.
- [x] Wörterkarte: drei Auto-Ziele mit weichem Pfad; manueller Hover stoppt den Lauf und zählt als erledigt.
- [x] Zustände: echte 512er-Aktivierung als horizontaler Vektor, pmatrix-Umschalter, responsive ohne Scrollen.
- [x] Halluzinationen: Next springt nicht mehr fest; Prüfschicht mit externen Schritten dauerhaft rechts.
- [x] Loss-Kurve: Loss sinkt mit jedem Trainingsschritt, Testphase friert ihn ein.
- [x] Funktion/Architektur: alle drei Buttons bei Next, kein `___`, fθ links und P(next) rechts, Loss sichtbar.
- [x] Gefahren: Verteidigungskarten haben feste 104-px-Höhe; nur der Text wechselt.
- [x] Grenzen: klickbare Teststationen, zweispaltiger Prüfstand, ruhigere Kompaktansicht.
- [x] Abschlussprüfung: 1440×1000 und 1280×800, DE und EN; alle betroffenen Folien passen ohne Scrollen, keine Console-Fehler. `js_validator.py`: 0 Fehler, 0 Warnungen. `git diff --check`: sauber.
- Zusätzlicher Fix nach Nutzerfeedback: Corpus endet auf `in`; `fθ("… Italien?")` links, `P(nächstes Token)` rechts; das zweite Glitch-Beispiel (`TheNitromeFan` → `182`) ist wieder da, nur ohne Zwischenlabel.

## Runde 2: „Das Modell als Funktion“ vertiefen

### Vorherige Todos erneut geprüft

- [x] `fθ("Paris ist die Hauptstadt und größte Stadt in ")` endet auf `in`; Ziel ist `Frankreich`.
- [x] `fθ("Was ist die Hauptstadt von Italien?")` steht links, `P(nächstes Token)` rechts.
- [x] Das zweite Glitch-Beispiel `TheNitromeFan → 182` ist wieder da; nur das Zwischenlabel fehlt.
- [x] Glitch-Token-Metazeile und „Noch ein realer Prompt“ sind entfernt.
- [x] Glitch-Vektor ist größer und passt bei 1440×1000 sowie 1280×800.
- [x] Wörterkarte bewegt den virtuellen Zeiger an drei Ziele; manueller Hover stoppt ihn.
- [x] Zustände zeigen echte 512 Werte als horizontalen Vektor und optional als pmatrix.
- [x] Halluzinationen bleiben nicht auf dem ersten Typ hängen; Prüfschicht ist dauerhaft sichtbar.
- [x] Gefahrenkarten behalten ihre feste Höhe.
- [x] Grenzen haben klickbare Stationen und ein ruhigeres zweispaltiges Board.
- [x] Kein `___` mehr in `fθ(...)`.

### Neue Punkte

- [x] Next geht sichtbar durch alle drei Buttons: Pretraining → Fine-tuning → Test.
- [x] Unter jedem aktiven `fθ("…")` steht eine Underbrace mit Beispiel-Label.
- [x] Pretraining zeigt auf weißem Grund syntax-highlighted Wikipedia-HTML des ersten sichtbaren Paris-Satzes.
- [x] Darunter steht: echter Wikipedia-Auszug, CC BY-SA 4.0, und was das Modell daraus lernt.
- [x] `P(nächstes Token)` wird bei jedem Trainingsschritt komplett neu aufgebaut und weich animiert.
- [x] Loss zeigt nur die Punkte bis zum aktuellen Schritt, nicht die ganze Zukunft.
- [x] Loss heißt nicht mehr „fiktiv“; darunter erklärt: wie falsch das Modell liegt, je niedriger desto besser.
- [x] Layout nutzt den linken Raum für den Wikipedia-Code, ohne auf 1440/1280 zu scrollen.

### Abschluss Runde 2

- Geprüft bei `1440×1000` und `1280×800`, jeweils DE und EN.
- Pretraining: Wikipedia-HTML sichtbar, weißer Grund, Syntaxfarben für Tags/Attribute/Werte, Herkunfts- und Lernhinweis darunter.
- Fine-tuning: Underbrace „Beispiel aus dem Trainingsdatensatz“.
- Test: Underbrace „Testbeispiel: nie im Training“; Training bleibt deaktiviert.
- `P(nächstes Token)` wird bei jedem Trainingsschritt neu aufgebaut (`rebuilt: true`), Werte animieren weich.
- Loss zeigt nur die Punkte bis zum aktuellen Schritt; Erklärung „je niedriger, desto besser“ steht darunter.
- Keine Console-Fehler; `node --check` sauber; `js_validator.py` 0 Fehler / 0 Warnungen; `git diff --check` sauber.
