# EOY — Merkliste und Umsetzungsstatus

Stand: 29. November 2026

Diese Datei hält die drei größeren Baustellen und ihren Umsetzungsstand fest.
Sie ergänzt `todo_eoy_next.md`.

## 1. „Grenzen: Was LLMs nicht zuverlässig können“ — immersiv und schön — **umgesetzt**

- **Dateien:** `data.js` (`aiLimitsSub`), `demos/limitslab.js`, `learnsys.css`
  (`.ls-ll-*`).
- **Aktueller Zustand:** vier Stress-Tests: Formatierung, Zitat,
  Kalibrierung/Wissensgrenze, langer Kontext. Die Inhalte sind gut, wirken aber
  wie eine Erklärliste und nicht wie ein erlebbarer Testparcours.
- **Ziel:** deutlich weniger Fließtext, stärkere visuelle Führung, klare
  Einzelschritte, echte „Aha“-Bewegung. Jeder Test soll sich wie eine kleine
  interaktive Prüfung anfühlen, nicht wie eine Folie mit vier Textboxen.
- **Inhaltlich behalten:** ein Prompt ist eine Stichprobe; Format kann Labels
  kippen; Zitate können erfunden sein; Konfidenz ist kein Weltzugriff;
  lange Kontexte nutzen die Mitte schlechter; „weiß nicht“ ist eine gültige
  Antwort; Unsicherheit sichtbar machen.
- **Akzeptanz:** Der Testparcours ist ohne lange Vorrede verständlich, die
  vier Bruchstellen sind visuell unterscheidbar, und die Gegenmaßnahmen werden
  als konkrete Handlung gezeigt. DE und EN identisch.

## 2. Hover nur auf echten Elementen — alle Demos — **umgesetzt**

- **Dateien:** `learnsys.js`, `demos/_core.js`, alle `demos/*.js` mit
  Canvas-/Pointer-Handling, besonders `deep3d.js`, `unembed.js`,
  `hallucinationtypes.js`, `limitslab.js`, `agents.js`, `agentrag.js`.
- **Regel:** Ein leerer Canvas, Hintergrund oder eine Fläche ohne gezeichnetes
  Element darf **keinen** Standard-„hover über ein Element …“-Tooltip zeigen.
  Ein Tooltip erscheint nur, wenn der Zeiger tatsächlich über einem gezeichneten
  Element mit eigenem Hover-Ziel liegt.
- **Aktueller Stand:** Induktionsschaltkreis wurde zuerst gefixt; die übrigen
  Demos sind noch nicht vollständig geprüft. Einige Canvas-Tips nutzen noch
  globale Fallbacks oder zeigen den gesamten Canvas-Text.
- **Vorgehen:** Jede Demo mit `canvasTip`, `__lsHits`, `pointermove` oder
  `data-tip` einzeln durchgehen: leere Fläche, gezeichnetes Element, Rand,
  Touch. Den Fallback pro Demo entfernen oder auf echte Treffer begrenzen.
- **Akzeptanz:** Headless-Hover über leere Canvasflächen erzeugt keinen Tip;
  Hover über echte Elemente zeigt den passenden Text. Keine Regression bei
  Tastatur-/Touch-Bedienung.

## 3. „Arten von Halluzinationen“ — zwei Fenster gleichzeitig — **umgesetzt**

- **Dateien:** `demos/hallucinationtypes.js`, `learnsys.css` (`.ls-hx-*`),
  `data.js` (`hallucinationCauses`).
- **Aktueller Zustand:** Chat und Risiko/Quelle sind über Tabs getrennt. Im
  Chat-Tab stehen Chat und Quellenprüfung zwar nebeneinander, aber Risikokarte,
  RAG-Abruf und Gegenmaßnahmen liegen im separaten Risiko-Tab. Dadurch sieht man
  Antwort und Prüfung/Gegenmaßnahme nicht gleichzeitig.
- **Ziel:** Zwei dauerhaft sichtbare Fenster:
  - links: Chat/Beispiel mit Frage, Antwort, Konfidenz;
  - rechts: Deckung, Quelle/RAG, Risikokarte, FActScore und Gegenmaßnahmen.
  Kein Tab-Wechsel mehr für die Kernansicht.
- **Interaktion:** Gegenmaßnahmen (RAG, Gegenprüfung, Selbstkonsistenz,
  Aktualität, Zitatprüfung) live umschalten und die Wirkung sofort neben der
  Antwort sehen. RAG-Abruf und Quellen sollen gleichzeitig mit dem Chat sichtbar
  sein, nicht als versteckter Tab.
- **Vereinfachen:** Die vier Kernfälle reichen: falsches Wissen, erfundene
  Quelle, Widerspruch zur Quelle, ungedeckte Ergänzung. Weniger doppelte
  Erklärungen, keine wiederholten „Quelle/RAG/Gegenprüfung“-Blöcke.
- **Unsicherheit:** „Das weiß ich nicht“ als gültige, sichtbare Antwort
  mitdenken; Unsicherheit senkt das Halluzinationsrisiko, statt nur hilfreich
  wirken zu müssen. Lautes Denken füllt den Kontext mit Zwischenschritten, auf
  die später zurückverwiesen werden kann.
- **Akzeptanz:** Auf einer Breite von ca. 1440 px sind Chat und Prüf-/RAG-Fenster
  gleichzeitig sichtbar; ein Umschalten einer Gegenmaßnahme aktualisiert
  Risikokarte, Deckung und Urteil live. Auf schmalen Viewports sauber
  untereinander, ohne horizontales Scrollen.

## Status 29.11.2026

- Grenzen: Prüfstand-Hero, kürzerer Text, vier Versuche als parcoursartige Oberfläche.
- Hover: globaler Canvas-/Container-Fallback entfernt; Demo-Provider mit generischen Fallback-Texten auf leeren Flächen bereinigt.
- Halluzinationen: Risikokarte, Quelle/Deckung und Gegenmaßnahmen dauerhaft rechts neben dem Chat; Tab-Leiste ausgeblendet und auf Chat fixiert.

## Pflicht vor „fertig“

- DE und EN gemeinsam ändern, nicht nur eine Sprache.
- `node --check` für geänderte JS-Dateien, `js_validator.py`, `git diff --check`.
- Headless-Prüfung der betroffenen Folien in DE und EN; keine Console-Fehler.
- `todo_eoy_next.md` und diese Datei nach Erledigung aktualisieren.
