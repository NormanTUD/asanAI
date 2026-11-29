# EOY — Konsistenz- und Widerspruchsprüfung

- **Stand:** 29. November 2026
- **Umfang:** 31 Steps, 70 Substeps, Deutsch und Englisch (140 gerenderte Ansichten)
- **Methode:** Laufzeit-Extraktion der Slide-Texte über `LearnSys.go`, Querlesen der Steps, Stichproben gegen die zitierten Quellen. Die Befunde wurden anschließend umgesetzt; der Status steht unten.
- **Dateien:** `data.js`, `demos/*`, `learnsys.css`; die EN-Fassung ist weitgehend eine Spiegelung der DE-Fassung, die Befunde gelten daher für beide Sprachen.

## Kurzfassung

Die schwersten inhaltlichen Spannungen:

1. **Attention addiert Tokens statt Value-Vektoren** (Step 8 gegen Steps 9.2/9.5).
2. **BPE startet mit „256 Zeichen“**, obwohl 256 Byte-Werte gemeint sind (Step 4 gegen Step 3).
3. **Der Wochentags-Kreis wird „Unterraum“ genannt** (Step 5.1); ein Kreis ist kein linearer Unterraum.
4. **„Kleinster Winkel“ als Next-Token-Ziel** steht gegen die spätere korrekte Aussage, dass Länge und Dot-Produkt die Wahrscheinlichkeit mitbestimmen (Steps 1/17 gegen 19).
5. **SolidGoldMagikarp wird als regelmäßiger r/counting-Nutzer dargestellt**; die zitierten Quellen stützen diese konkrete Herkunft nicht sicher.
6. **Induktionsbeispiel wechselt mitten in der Unterfolge von Hund zu Auto** (Step 11.1 zu 11.2/11.3); inhaltlich kein Widerspruch, aber ein Bruch in der Beispielkontinuität.
7. **Mehrere doppelte bzw. fast identische Substeps** (u. a. 15.0/15.1 und 2.0/2.4) erhöhen die Redundanz.
8. **Titel „Architektur“, Text beginnt aber mit Daten/Training** (Step 1.0); redaktionelle Unschärfe.

## Umsetzungsstand (29.11.2026)

- **C1 behoben:** Step 8 sagt jetzt, dass Attention die Value-Vektoren mischt, nicht die Token-Embeddings.
- **C2 behoben:** Byte-Level-BPE startet mit 256 Byte-Werten; Character-Level-BPE ist getrennt erklärt.
- **C3 behoben:** Der Wochentags-Kreis heißt jetzt Teilmenge/Untermannigfaltigkeit, nicht linearer Unterraum.
- **C4 behoben:** Steps 1 und 17 nennen den höchsten Logit als Ziel und qualifizieren Winkel und Länge.
- **C5 behoben:** Die SolidGoldMagikarp-Herkunft ist als unsicher markiert.
- **C6 behoben:** Step 11.2 kündigt das neue Ampel/Auto-Beispiel ausdrücklich an.
- **C7 geprüft:** 2.4 heißt jetzt „Von Gauß zu Texten“, damit der Titel nicht doppelt ist. 15.0/15.1 und 30.3/30.4 sind im Quelltext keine Duplikate; die Laufzeit-Extraktion hatte dort denselben Zustand zweimal gelesen. Keine Inhalte entfernt.
- **C8 behoben:** Step 1 beginnt mit der Fünf-Stufen-Architektur und ordnet Daten/Training davor ein.
- **Zusätzlich behoben:** Day 4 verlor durch `pairedSubsteps` den Glitch-Token-Substep; die Tokenizer-Substeps sind jetzt IDs → Glitch-Tokens → BPE.
- **Zusätzlich:** Die UTF-8/ZWJ-Erklärung zur schwarzen Katze steht jetzt auf der BPE-Folie; Byte-Level-BPE wird dort als Lösung genannt.

Geprüft mit `node --check data.js`, `git diff --check` und Headless-Chrome für DE/EN an den Tagen 2, 3, 4, 6, 9, 12, 18 und 31.

## Befunde

### C1 — Attention: Tokens oder Value-Vektoren?

**Priorität:** hoch  
**Orte:** 8.0 „Attention bewegt Punkte anhand des Kontextes“; 9.2 „Attention als Mischung der Value-Vektoren“; 9.5 „Head 2 als Value-Mischung“

Step 8 sagt:

> „Dadurch ist es möglich, jedes Token neu zu berechnen, indem man es prozentual mit allen anderen Tokens addiert.“

Step 9.2/9.5 sagt dagegen korrekt:

> „Attention als Mischung der Value-Vektoren“  
> „Die Ecken sind die gelernten Value-Vektoren der drei Tokens. Attention mischt sie mit Gewichten.“

**Warum das ein Widerspruch ist:** Attention addiert nicht die Token-Embeddings selbst, sondern die projizierten Value-Vektoren \(v_j = W_V x_j\). Step 8 vermittelt die falsche Vorstellung, Token würden direkt prozentual addiert.

**Korrekturvorschlag:** In 8.0 „mit den Value-Vektoren der anderen Tokens“ schreiben und den Unterschied zwischen Token, Key, Query und Value einmal nennen. Die Formel in 9.0 bleibt die authoritative Erklärung.

---

### C2 — BPE: 256 Zeichen oder 256 Byte-Werte?

**Priorität:** hoch  
**Orte:** 3.0 „Text wird zu IDs“; 4.0 „BPE: Bytes/Zeichen → Paare → Merges“

Step 4 sagt:

> „BPE beginnt normalerweise mit einer Liste von 256 fest definierten Zeichen, das sind alle Kombinationen, die in einem Byte (\(2^8=256\)) vorkommen können.“

Step 3 sagt:

> „Byte Pair Encoding beginnt mit Zeichen oder Bytes …“

**Warum das ein Widerspruch ist:** Byte-Level-BPE beginnt mit **256 Byte-Werten** (0–255), nicht mit 256 „Zeichen“. Ein Byte-Wert ist nicht dasselbe wie ein Zeichen. Die beiden Steps vermischen Byte-Level-BPE und Character-Level-BPE.

**Korrekturvorschlag:** In 4.0 klar trennen:

- Byte-Level-BPE: 256 Byte-Werte.
- Character-Level-BPE: die Zeichen des Korpus.

Und in 4.0 „256 Tokens vom Anfang“ durch „256 Byte-Tokens“ ersetzen, wenn Byte-Level-BPE gemeint ist.

---

### C3 — Wochentags-Kreis als „Unterraum“

**Priorität:** hoch (fachlich falsch)  
**Ort:** 5.1 „Wochentage auf einer Linie“

Step 5.1 sagt:

> „Da auf Sonntag wieder Montag folgt, bilden sie einen Kreis. Dieser Kreis ist ein Beispiel für einen sogenannten Unterraum: ein Raum, der eingebettet ist in einen höheren Raum, aber in sich abgeschlossen ist.“

**Warum das falsch ist:** Ein Kreis ist kein linearer Unterraum. Ein Unterraum muss den Nullvektor enthalten und unter Addition und skalarer Multiplikation abgeschlossen sein. Ein Kreis erfüllt das nicht. Gemeint ist eine Teilmenge, ein topologischer Teilraum oder eine Untermannigfaltigkeit.

**Korrekturvorschlag:** „Teilmenge“ oder „Untermannigfaltigkeit“ schreiben. Wenn „Unterraum“ im linearen Sinn gebraucht wird, eine Gerade oder Ebene als Beispiel nehmen.

---

### C4 — „Kleinster Winkel“ vs. Länge und Dot-Produkt

**Priorität:** mittel  
**Orte:** 1.0 „Architektur“, 17.0 „Die Rolle von neuronalen Netzen im Transformer“, 19.0 „Länge vs. Richtung“

Step 1/17 formulieren das Ziel als:

> „das letzte Wort den geringsten Winkel hat“  
> „der letzte Token … hat den geringsten Winkel zum nächsten Wort“

Step 19 sagt korrekt:

> „Der Winkel … korreliert aber durch die zusätzliche Längenskalierung nicht 1:1 direkt mit der Wahrscheinlichkeit.“  
> „Logit = \(w_i \cdot x = \|w_i\|\,\|x\|\cos\theta_i\)“

**Warum das eine Spannung ist:** Der nächste Token wird über Logits und Softmax gewählt, nicht über den reinen Winkel. Die Winkelformulierung ist eine didaktische Vereinfachung, aber sie klingt wie die exakte Zielfunktion. Step 1/17 und Step 19 widersprechen sich in der Genauigkeit.

**Korrekturvorschlag:** In 1/17 „Richtung/Logit“ oder „kleinster Winkel, verstärkt durch die gelernten Längen“ schreiben und auf 19 verweisen.

---

### C5 — SolidGoldMagikarp und r/counting

**Priorität:** mittel (Quellenüberdehnung)  
**Ort:** 3.1 „Wenn Tokens keinen Sinn ergeben“

Step 3.1 sagt:

> „Der Name gehört zu einem Reddit-Nutzer, der in den Zählthreads von r/counting sehr häufig vorkam und dadurch als Token gelernt wurde.“

**Quellenlage:** Land & Bartolo (2024) belegen Glitch-Tokens und nennen SolidGoldMagikarp; Rumbelow & Watkins (2023) berichten, dass SolidGoldMagikarp ein Reddit-Nutzer war, und diskutieren r/counting als plausiblen Herkunftsort für solche Usernames. Der Blog enthält aber auch die Einschränkung, dass SolidGoldMagikarp „for other reasons“ tokenisiert worden sein könnte. Die konkrete Kette „war regelmäßig in r/counting → wurde deshalb Token“ ist damit nicht sauber belegt.

**Korrekturvorschlag:** Abschwächen zu: „Der Name wird mit einem Reddit-Nutzer und Zählthreads in Verbindung gebracht; die genaue Herkunft ist nicht vollständig geklärt.“ Oder die genaue Quelle für die Zählthread-Verbindung ergänzen.

---

### C6 — Induktionsbeispiel: Hund vs. Auto

**Priorität:** niedrig (Kontinuität, kein Faktenwiderspruch)  
**Orte:** 11.1 „Arten von Heads: Induktion“; 11.2 „Zwei Schichten, ein Trick“; 11.3 „Kontext kippt die Kopie“

Step 11.1 verwendet:

> „Hund bellt … Hund“ → „bellt“

Die direkt folgenden Steps 11.2/11.3 verwenden:

> „Ampel grün, Auto fährt … Auto …“ → „fährt“  
> „Ampel rot, Auto …“ → „hält“

**Warum das auffällt:** Kein Widerspruch, aber die Unterfolge wechselt ohne Markierung das Beispiel. Leser:innen müssen das Muster erneut aufbauen; die frühere Copy-Head-Folie bleibt beim Hund.

**Korrekturvorschlag:** Entweder bei einem Beispiel bleiben oder in 11.2 explizit „Neues Beispiel:“ schreiben. Wenn die Hundefolie bleibt, den Auto-Kontext nur als Gegenbeispiel kennzeichnen.

---

### C7 — Doppelte bzw. fast identische Substeps

**Priorität:** niedrig (Redundanz)  
**Orte:** 15.0/15.1 „Tiefe Netze biegen die Kurve“; 2.0/2.4 „Gauß, Ceres und die Daten“; 30.3/30.4 „Predictive Processing“

- 15.0 und 15.1 haben denselben Titel und nahezu denselben Body; der Unterschied liegt offenbar nur im Demo-Zustand.
- 2.0 und 2.4 wiederholen denselben Eröffnungsabsatz über Texte und Gauß.
- 30.3 und 30.4 tragen beide den Titel „Predictive Processing“.

**Warum das auffällt:** Kein Widerspruch, aber die Wiederholungen lassen die Folien länger wirken und erschweren die Navigation.

**Korrekturvorschlag:** Zusammenführen, einen der beiden Substeps entfernen oder den zweiten klar als Vertiefung/Gegenbeispiel betiteln.

---

### C8 — „Architektur“ beginnt mit Daten und Training

**Priorität:** niedrig (redaktionelle Unschärfe)  
**Ort:** 1.0 „Architektur“

Der Titel und Kicker sagen „Architektur“, der Body beginnt aber mit klassischem Programmieren, Machine Learning, Modellfunktion und den zwei Trainingsphasen. Die eigentliche Architektur (Tokenizer → Embedding → Transformer → Unembedding) kommt erst später im selben Body.

**Warum das auffällt:** Kein Widerspruch, aber der Einstieg passt nicht zum Titel. Leser:innen erwarten eine Architekturübersicht und bekommen zuerst eine Trainings-/Daten-Einführung.

**Korrekturvorschlag:** Mit einem Satz zur Architektur beginnen und Daten/Training danach als Vorstufe erklären.

## Weitere Funde nach C1–C8

- **BPE erscheint zweimal:** Day 4, Substop 3, und Day 5 zeigen dieselbe BPE-Folie mit demselben Body. Day 5 ist ein eigener Kalendereintrag; Day 4 hängt BPE über `pairedSubsteps` zusätzlich an. Das ist kein Faktenwiderspruch, aber eine echte Doppelung. Entscheidung nötig: `pairedSubsteps` entfernen und Day 5 als BPE-Ziel lassen, oder Day 5 zu einem anderen Schritt machen.
- **Day 11, zweiter Substop:** Beide Substops hießen „Attention: Was ist relevant?“, obwohl der zweite den Code-Fall zeigt. Der zweite heißt jetzt „Attention im Code“ / „Attention in code“.
- **Day 3, Gauß-Teaser:** Der deutsche Teaser hatte „Wenn die Teleskop besser werden“, „fand in das maschinelle Lernen“ und „wie gut ein Neuronales Netz ist auf seinen Daten“; im englischen Teaser waren Body und Teaser bei `sigma: 2` und `sigma: 1` vertauscht. Beide sind an den jeweiligen Body angeglichen.
- **Day 11, Grammatik:** „ist die Fehler der Tippfehler wichtig“, „in die selbe Region“, „impliziert dass“ und „ein oft Oberflächenunterschied“ sind korrigiert.
- **Gauß-Box:** „fand in das maschinelle Lernen“ heißt jetzt „fand ihren Weg in das maschinelle Lernen“.

## Geprüft, aber kein Widerspruch

- **GPT-2 small 768 vs. Othello-GPT 512:** unterschiedliche Modelle, keine widersprüchlichen Angaben.
- **Causal Mask in 8.0 vs. „ohne Causal Mask“ in 9.1/9.4:** Die Folien kennzeichnen die Darstellung ausdrücklich als Variante ohne Maske.
- **„Token-IDs“ vs. „Richtungen/Vektoren“:** Das ist die Pipeline Tokenizer → Embedding, kein Widerspruch.
- **MSE in der Gauß-Folge vs. Cross-Entropy im LLM:** Die Folien sagen selbst, dass MSE hier der Anschauung dient und LLMs CCE nutzen.
- **512-dim Residualstrom (Othello) vs. 768 (GPT-2):** modellabhängig, kein Widerspruch.
- **TheNitromeFan → 182:** als beobachtete Antwort in der optionalen Referenzliste; die Erklärung „Nähe zu Zahlen“ ist ausdrücklich als plausibel, nicht bewiesen markiert.

## Nächste Schritte

1. Entscheiden, ob Day 5 weiterhin eine eigene BPE-Folie bleibt und Day 4 den BPE-Substep verliert, oder ob Day 5 einen anderen Inhalt bekommt.
2. Nach dieser Entscheidung die Tagesnavigation und die Kalender-Vorschau für Day 4/Day 5 erneut prüfen.
3. Die verbleibenden Teaser/Body-Duplikate nur bei Bedarf angleichen; die sichtbaren Bodies sind konsistent.
