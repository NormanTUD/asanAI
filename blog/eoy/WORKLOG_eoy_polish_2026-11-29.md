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
- [x] fθ(x) lernt aus Daten: fiktive Loss-Kurve fällt mit jedem Trainingsschritt.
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
- [x] Loss-Kurve: fiktiver Loss sinkt mit jedem Trainingsschritt, Testphase friert ihn ein.
- [x] Funktion/Architektur: alle drei Buttons bei Next, kein `___`, fθ links und P(next) rechts, Loss sichtbar.
- [x] Gefahren: Verteidigungskarten haben feste 104-px-Höhe; nur der Text wechselt.
- [x] Grenzen: klickbare Teststationen, zweispaltiger Prüfstand, ruhigere Kompaktansicht.
- [x] Abschlussprüfung: 1440×1000 und 1280×800, DE und EN; alle betroffenen Folien passen ohne Scrollen, keine Console-Fehler. `js_validator.py`: 0 Fehler, 0 Warnungen. `git diff --check`: sauber.
- Zusätzlicher Fix nach Nutzerfeedback: Corpus endet auf `in`; `fθ("… Italien?")` links, `P(nächstes Token)` rechts; das zweite Glitch-Beispiel (`TheNitromeFan` → `182`) ist wieder da, nur ohne Zwischenlabel.
