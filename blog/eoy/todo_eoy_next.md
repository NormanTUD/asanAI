# EOY next pass — checklist (2026-11-22)

New durable checklist for the remaining work. Work top to bottom; update this
file after every completed item.

> Offene Details für Grenzen, Hover nur auf echten Elementen und die zwei
> Halluzinations-Fenster stehen verbindlich in `TODO_OPEN_EOY.md`.

## Stand 29.11.2026

Fertig in dieser Runde:

- Deep3D: neutrale Layer-Labels, LaTeX-Heatmap-Hover, Formel-Tab per Klick, Live-x/y/L1/L2, `\dots`-Fix.
- „Neuronale Netze approximieren jede Funktion“: Formel-/Bild-/Grenzen-Overlays in fünf Breiten getestet, kein Overlap.
- „Der Raum biegt sich“: Matrix-Slider erst beim Klick auf die Zahl.
- Golden Gate Claude: Liebesgeschichte, kohärenter, aber brückenfixierter Chat.
- „Wo liegt Paris?“: Bild-Ladespinner.
- Agent-RAG: `[4815]`/`[4816]`-Kontextbox, RAG-Abkürzung, kurze Credits, keine überlangen Labels, kein „Simulation · fiktive Datei“.
- Agent-Tools: sichtbare Konsole mit Eingabe/Output, RAG-Kontext, Bash-Hover, konsistente Kaffeemaschinen-Story.
- Halluzinationen: vier Kernfälle, lokale Archivsignatur statt Ishango, Unsicherheit/„weiß nicht“/lautes Denken erklärt.
- Architektur als Funktion: Testdatensatz, klickbarer Kandidatenpfad, Zahlen → Wörter → Hilfswörter.

Offen:

- Punkt 14: Hover nur auf echten Elementen, alle Demos.
- Punkt 19: „Grenzen: Was LLMs nicht zuverlässig können“ immersiv umbauen.
- Punkt 22: Architektur als Funktion, x/Transformer/Tokenpfad neu.

## Done already (do not redo)

- Takeaway: no green focus cycle, no jumping, no `[object HTMLDivElement]`.
- Attention: fully connected weighted graph, visible `␣` tokens, 2D vector panel.
- Residual: high-contrast labels and a pale-blue stream panel.
- Hallucination types: context vs training data, RAG lost-in-the-middle
  (Liu et al., 2023), source-kind strip.
- Risk/limits/society: unequal-access bias, Hugging Face alignment incident,
  four-test limits bench, society value chain.
- Mary's Room: grayscale world, no S/W/Rot labels.
- Architecture: current sub-step marker, next-pages subnav removed, animated
  5-layer trajectory with hover, f(x) card, Attention → LayerNorm → FFN order.
- FFN: the "Im FFN: auffächern und zurück" sub-slide was removed on request;
  the role slide is the only FFN substep.
- "Zwei Schichten, ein Trick": A/B can span word groups/sub-sentences.
- "Drei Dimensionen": human plane flat, category planes, layer text labels gone.
- "Wie findet man gute Punkte?": wider surface, valley camera, momentum inside,
  green bottom 10%, red top.
- "Tiefe Netze biegen die Kurve": full dynamic width.
- "Die Rolle von neuronalen Netzen im Transformer": bend content shifted down.
- "Ähnliche Worte finden": stop/start rotation.
- "Die Karte der Wörter": high-contrast hover percentage bars.

## Open tasks

1. **3D "Drei Dimensionen" — examples, then directions** — **done**
   - No category planes in 3D.
   - 3D starts with points while the examples through Rüde − Mann + Frau are
     explored; the Zauberer − Mann + Frau example is gone.
   - A separate Richtungen button switches to bare arrows from the origin; the
     points disappear and the formula/table are hidden.
2. **"Die Architektur als Funktion" — move to its own sub-slide** — **done**
   - New `demos/fx.js` scene and `bausteineFunctionStep`; order is now
     architecture overview → function sub-slide → data slide.
   - The f(x) card keeps pretraining/fine-tuning, the Nudge button, and the
     Matte / Heizung / Gleichung options with explicit status labels.
3. **Residual stream — left long line** — **done**
   - Vertical left line with hover tooltips; 3-column layout with mobile
     fallback. The text says the embedding tokens form the initial values and
     every layer adds to these word positions.
4. **Test fixes** — **done**
   - Removed the "Die nächsten Seiten …" phrase from the architecture body.
   - FFN separation canvas now has an aria-label in the HTML.
   - Tests updated for the new sub-step order and the f(x) slide.
5. **f(x) Nudge interaction**
   - Make the Nudge button green.
   - Pressing Next on the f(x) slide should click the Nudge a few times
     (advance the steps) before leaving the slide.
6. **f(x) Nudge behavior** — **done**
   - Nudge itself twice automatically; the reader can continue to 99%.
   - At 99% the percentages stay still; the green button stays active and
     shows one fluctuation when pressed. Next advances the examples.
7. **3D: planes out, arrows guaranteed**
   - Remove the category planes from the 3D view completely.
   - In 3D, every word must be a bare arrow from (0, 0, 0) to the word position;
     no points, no planes.
   - Implement five independent guards (state, draw, points, arrows, aria/test)
     and add comments so this cannot regress silently.
8. **Final gate**
   - DE + EN media suite.
   - `eoy_pages_test` 27/30/31 and the full suite.
   - `js_validator`, `php -l`, commit/push.
9. **History slides — detail pass** — done
   - Text now uses the left column; figures and diagrams sit on the right.
   - Rosenblatt portrait moved from “Fehler rückwärts” to the perceptron tab.
   - Hebb (1949), The Organization of Behavior, is cited for the first
     influential learning rule; the note says “neurons that fire together, wire
     together” is a later slogan, not Hebb's wording.
   - Walter Pitts and Frank Rosenblatt now have their early lives, work, and
     ends on the slide (IBM 704, Mark I, Charles Wightman, R. D. Joseph, 1971).
   - Facts and legally usable images were pulled from `../history.php`; credits
     stay in the captions.
10. **Agent-RAG onboarding** — done
    - The slide now has a local “Weiter” button that starts the upload and names
      the next background step; the status line explains each step in place.
11. **Agent tools window** — done
    - “Ein Agent ist dasselbe Modell mit Werkzeugen” now uses the chat-window
      look from slide 1 (bubbles, app bar, compose field).
12. **learnsys-texts — remaining groups** — open
    - The 16 DE/EN prose bodies are translated and applied; the group/source
      trees and the ambiguous 2.3, 8.1, 9.0, 11.3–11.6 entries remain.
13. **Drei Dimensionen — Next to Richtungen** — done
    - Next walks the examples and ends in the bare-arrow “Richtungen” view.
    - The word `<select>` was removed; words are chosen by clicking the canvas
      or the mini table.

## Notes

- f(x) slide order: `bausteineIntro` → function sub-slide. The old `bausteineData` slide is removed.
- Do not fake LLM output; the limits page keeps its simulation labels.
- Sources used in this pass: Liu et al. 2023; Gururangan et al. 2022; Joshi et al.
  2020; Dodge et al. 2021; Ozer et al. 2026; Zhang 2026.
14. **Hover only on real elements — all slides** — done
    - Empty canvas/background must not show a default "hover an element …"
      tooltip. Only show a tooltip when the pointer is actually over a drawn
      element with its own hover target.
    - Induction circuit fixed first; audit every other demo (`updateTip` /
      pointer handling) and keep the rule global.
15. **Induction circuit — context counterexample** — done
    - Add a second circuit sub-demo after the normal one, reachable with
      Next/arrow keys, with the same architecture and layout.
    - Concrete example: green light / car drives → red light / car. The
      induction head still proposes “drives”; the FFN gate reads red, weakens
      the copy, and unembedding chooses “stops”.
    - FFN gates strengthen by different amounts in the normal case; both
      signals still get through. In the counterexample they suppress the copy.
16. **Induction — attention-head matrices on hover** — done
    - Hovering the attention sublayer of either transformer layer shows a
      colourful attention heatmap for the example sentence.
    - Use token labels plus ellipsis/dots like a TeMML pmatrix, but heatmap
      cells instead of numbers. Keep it in the hover card.
17. **Induction — OV wording** — done
    - Remove “dadurch steigt seine Wahrscheinlichkeit”. OV writes the content
      locally into the residual vector; whether it wins is decided later by FFN,
      other heads, and unembedding.
18. **Fine-tuning generalization — done**
    - Explain that the second fine-tuning question was not in the dataset: step 1 learns facts such as what Wikipedia says about Italy, step 2 learns the question-and-answer form, so the model can answer questions on topics for which it saw no questions.
19. **„Grenzen: Was LLMs nicht zuverlässig können“ — immersive Überarbeitung** — done
    - Weniger Text, stärkere visuelle Führung, klare Beispiele; nicht wie eine Liste von Einschränkungen, sondern als erlebbarer Testparcours.
20. **„Neuronale Netze approximieren jede Funktion“ — Overlay-Fix, endgültig** — done
    - Formeln (live), eigenes Bild, Grenzen und alle Details dürfen beim Öffnen niemals über dem Bild/den Overlays liegen.
    - Fünf verschiedene Ansichten/Öffnungszustände durchtesten; Layout so bauen, dass der geöffnete Inhalt den Bildbereich nach unten schiebt statt ihn zu überdecken.
21. **Architektur als Funktion — Testdatensatz & Pfad** — done, wird durch 22 ersetzt
    - Zweiter Datensatz ist jetzt Testdatensatz, nicht Training.
    - Kandidatenpfad und dynamischer Prompt wurden eingebaut; Punkt 22 ersetzt die aktuelle `f_θ("…")`-Darstellung.
23. **Arten von Halluzinationen — zwei Fenster gleichzeitig** — done
    - Chat/Beispiel links; Deckung, Quelle/RAG, Risiko und Gegenmaßnahmen dauerhaft rechts daneben, ohne Tab-Wechsel.
    - Gegenmaßnahmen live umschalten und direkt neben der Antwort sehen; keine doppelte Chat-/Risk-Tab-Logik mehr.
