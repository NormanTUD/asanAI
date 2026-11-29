# EOY polish — worklog

Stand: 29. November 2026

Diese Datei begleitet die laufende Politur. Jeder Punkt wird erst abgehakt,
wenn er in DE und EN geprüft ist. Die offizielle Todo-Liste liegt zusätzlich in
opencode.

## Abnahmekriterien

- [ ] Glitch-Tokens: „_SolidGoldMagikarp ein Token · führendes Leerzeichen“
      ist weg; der frei gewordene Raum macht den unteren Bereich größer, ohne
      Überlauf.
- [ ] Glitch-Tokens: „Noch ein realer Prompt“ ist aus dem linken Fenster weg.
- [ ] Wörterkarte: Bei „Weiter“ fährt ein virtueller Zeiger drei Orte an,
      schnell, weich und natürlich; danach geht es weiter. Manueller Hover
      deaktiviert den Auto-Lauf und gilt als erledigt.
- [ ] Zustände: echte Vektordaten statt reiner Schemazahlen; Vektor horizontal
      scrollbar; optionaler Pmatrix-Umschalter; mindestens 200 × 200 px,
      möglichst vollständig im Screen.
- [ ] Halluzinationen: „Weiter“ auf der ersten Folie hängt nicht mehr zwischen
      Gedächtnis und RAG; die Prüfkette (Gegenprüfung, Selbstkonsistenz,
      Aktualität, Zitat) ist als dauerhaftes zweites Fenster sichtbar und klar
      als menschlich/extern verantwortlich markiert.
- [ ] fθ(x) lernt aus Daten: fiktive Loss-Kurve fällt mit jedem Trainingsschritt.
- [ ] Architektur/Funktion: „Weiter“ zeigt alle drei Buttons nacheinander;
      `___` ist aus `fθ("…")` entfernt; `fθ` nutzt die volle Breite und bricht
      den Satz möglichst nicht um.
- [ ] Gefahren: Karte 03 (Red-Teaming/Evals) behält ihre Maximalgröße beim
      Weiterklicken; nur der Text wechselt.
- [ ] Grenzen: immersiver, ruhiger, weniger verschachtelt; Spaß beim Ansehen
      und Arbeiten.
- [ ] DE/EN geprüft; `node --check`, `js_validator.py`, `git diff --check`,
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
- [ ] Glitch-Tokens.
- [ ] Wörterkarte.
- [ ] Zustände.
- [ ] Halluzinationen.
- [ ] Loss-Kurve.
- [ ] Funktion/Architektur.
- [ ] Gefahren.
- [ ] Grenzen.
- [ ] Abschlussprüfung.
