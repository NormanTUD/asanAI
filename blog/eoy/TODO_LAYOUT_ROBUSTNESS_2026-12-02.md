# Todo: Layout-, Scroll- und Zoom-Robustheit

Stand: 2026-12-02
Ziel: Keine Überlagerungen, kein abgeschnittener Inhalt, kein “nicht scrollbar”. Canvas darf bei Platzmangel mitwachsen, aber nur bis zu einer sinnvollen Obergrenze; danach scrollt die Folie.

## 1. Sofort / klein / risikoarm

1. **Qwen: Auto-Weiter nach Stopp verhindern**
   - Datei: `demos/residual.js`
   - Wenn die Layer-Ansicht gestoppt ist, darf die Folie nicht von selbst weitergehen.
   - “Weiter” nur noch durch explizite Nutzeraktion.
   - Slider-/Animationszustand dabei sauber halten.

2. **Qwen: Höhensprung unter “Top 5 Vorhersagen in Layer N” beseitigen**
   - Datei: `demos/residual.js`
   - Bereich für die Top-5-Zeile und die Werte darunter reserviert Höhe, damit die Layer-Nummer nicht das Layout darunter verschiebt.
   - Tabellarische Zahlen mit fester Zeilenhöhe.

3. **Qwen: Layer-Slider mit Raster und Einrasten**
   - Datei: `demos/residual.js`
   - Slider zeigt die Layer-Positionen sichtbar an.
   - Beim Loslassen rastet er auf ganze Layer ein.
   - Die Canvas-Animation bleibt trotzdem weich zwischen den Layern.

## 2. Als Nächstes / mittel

4. **Copy Heads: Scrollen und Canvas-Höhe bei kleinen Screens**
   - Datei: `demos/induction.js`
   - Demo-/Canvas-Bereich muss bei Platzmangel vertikal scrollen.
   - Canvas wächst mit dem verfügbaren Platz, aber mit Maximalhöhe.
   - Der ausgewählte untere Bereich darf nicht dauerhaft abgeschnitten sein.

5. **Induktion / “Zwei Schichten, ein Trick”: Überlagerungen beseitigen**
   - Datei: `demos/induction.js`
   - “nächstes Token: bellt”, “Wofür überhaupt?” und “Hund bellt … Hund bellt” dürfen sich bei kleinen Screens nicht überlagern.
   - Panels/Textblöcke umbrechen oder scrollen, statt übereinander zu liegen.
   - Gleiche Leitplanken wie bei Copy Heads.

6. **Concat: vertikales Scrollen ermöglichen**
   - Datei: `demos/headconcat.js`
   - Inhalt unterhalb des sichtbaren Bereichs muss erreichbar sein.
   - Keine abgeschnittenen Zeilen/Buttons.

7. **Aktivierung: Formel darf nicht hinter dem Plot verschwinden**
   - Datei: `demos/activation.js`
   - Formel, “Eigene CSV”, “ReLU(x)=max(0,x)” bleiben sichtbar oder sind scrollbar erreichbar.
   - Plot und Text skalieren gemeinsam mit der Höhe.

8. **Globales Zoom-/Kleinbildschirm-Verhalten vereinheitlichen**
   - Dateien: `learnsys.css` plus betroffene Demos
   - Einheitliche Regeln für `min-height:0`, `overflow:auto`, Canvas-Maximalhöhe und Umbruch.
   - Keine absoluten Overlays, die bei Browser-Zoom oder kleinem Viewport Inhalte überdecken.
   - Gilt insbesondere für alle oben genannten Demos.

## 3. Größer / Design

9. **“Zwei Tori werden getrennt” an den restlichen Folienstil angleichen**
   - Datei: `demos/topology.js`, ggf. `learnsys.css`
   - Gleiche Typografie, Karten, Farben und Abstände wie die übrigen Demos.
   - Optisch schöner und konsistenter, aber weiterhin passend und responsive.

## 4. Abschluss

10. **Verifikation erst nach Freigabe**
    - Kleine Viewports und hoher Browser-Zoom prüfen.
    - Fokus: keine Überlagerung, kein abgeschnittener Inhalt, vertikales Scrollen funktioniert.
    - Deutsch und Englisch gleich prüfen.

## Entscheidungen (geklärt)

1. **Scroll-Fallback:** Die ganze Folie scrollt vertikal. Canvas/Demo wachsen vorher bis zu einer gedeckelten Maximalhöhe.
2. **Zielbereich:** Layout muss bis **300 % Browser-Zoom** und **360 px Viewportbreite** ohne Überlagerung und ohne abgeschnittenen Inhalt funktionieren.

## Nächster Start

Mit den drei Qwen-Punkten beginnen, weil sie lokal begrenzt und schnell prüfbar sind.
