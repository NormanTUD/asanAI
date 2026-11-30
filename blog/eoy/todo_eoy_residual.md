# EOY / Residualstream / Abschlussfolie

## DONE
- [x] Root-`eoy.php` erstellt: lädt LearnSys-Inhalte direkt, nur freigeschaltete Tage, Testdatum per `?date=`/`?datum=`.
- [x] `_page.php` um Root-Modus (`$eoyMaxDay`, `$eoyBaseHref`, `$eoyRootCredit`) erweitert.
- [x] `data.js` kürzt Top-Level-Steps per `window.EOY_MAX_DAY`; Tageseiten bleiben unverändert.
- [x] Residual-Didaktik: „ohne Residual“ statt „normalerweise“, Backbone-/Vieltiefe-Erklärung.
- [x] ResNet-Quelle und Zitat in Loss-Box/Quellen auf He et al. (2015) korrigiert.
- [x] `demos/blocks.js` Residual-Body/FormulaNote gekürzt und fokussiert.

## IN WORK
- [ ] GPT-2-Residualdemo lädt Daten; Ursache „lädt nix“ beheben.
- [ ] GPT-2-Ansicht nicht „live“ nennen; Label auf „GPT-2“/„Durchlauf“ ändern.
- [ ] Slider für Layer 0–12 in die GPT-2-Ansicht einbauen.
- [ ] Automatischen Durchlauf durch die Layer smooth interpolieren.
- [ ] Nach Slider-Interaktion 60 Sekunden Ruhe, danach langsam wieder automatisch weiter.
- [ ] Alle 50 JSON-Dimensionen als je eine Bar zeigen, nicht dynamisch reduzieren.
- [ ] Tokenwechsel smooth interpolieren, sodass die Bars ineinander übergehen.
- [ ] Exaktes ResNet-Zitat verbatim auf der Residual-Stream-Seite ergänzen.
- [ ] `f_θ` auf „Das Modell als Funktion“ auf feste Maximalhöhe fixieren (kein Layoutsprung).

## TODO
- [ ] Abschlussfolie: Pitts/McCulloch, „Erkenne dich selbst“, Erkenntnistrieb als Motivator.
- [ ] Abschlussfolie: zwei Zitate untereinander (Alva Noë 2009; Nietzsche, JGB § 94).
- [ ] Bei „des Mannes“ Mouseover „auch der Frau :)“.
- [ ] Abschlussfolie „mouthwateringly gorgeous“, inspirierend, aber nicht überladen; DE/EN synchron.
- [ ] Root-`eoy.php` mit Testdaten prüfen: 2026-12-01, 2026-12-31, Base-URL, Assets, Credit.
- [ ] Syntax-/Diff-Checks: `node --check`, `php -l`, `git diff --check`.
