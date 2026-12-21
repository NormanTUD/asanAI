<?php include_once("functions.php"); ?>
<!--
COURSE_METADATA:
title: The Untold History of AI I: From the Big Bang to Civilisation
description: The displaced prerequisites, part I: from the first stars and the first cells to the first cities and the first scripts.
icon: &#129680;
part: 6
order: 2
color: text-secondary
topics: history, philosophy, society
tags: interested-layman
-->

<div class="md">
The main history of AI follows the ideas: perceptrons, backpropagation, transformers. This history follows the other line — the **displaced prerequisites**, the discoveries made in fields that had no intention of producing a computer, from the chemistry that purified silicon to the looms that taught machines to read punched cards.

Finishing this project is impossible. Every discipline we touch opens onto another, and a complete account would be the history of the world. We try anyway, but under a deliberate limit: we follow only the threads that can be shown to end, however indirectly, in a machine that learns. What follows is a selection, not an inventory.
</div>

<div class="md" data-depth="100">
## Why Is There Anything at All?

Before tracing the Big Bang or the first cell, a deeper question looms: **Why is there something rather than nothing?**

### Leibniz: The Principle of Sufficient Reason

The question received its most famous formulation from **Gottfried Wilhelm Leibniz**. Nothing exists without a reason; since the physical world is contingent, its explanation must lie outside itself in a **necessary being** whose non-existence would be logically impossible. This conviction that all reasoning is ultimately a form of calculation underlay his long-running *Characteristica Universalis* project (1679–1690); the 1686 treatise \cite[Generales Inquisitiones]{leibniz1686calculus} itself focuses on the logical analysis of notions and truths, not symbolic computation as such. The idea of reducing thought to calculation is articulated more explicitly in his earlier \cite[*Dissertio de Arte Combinatoria*]{leibniz1666combinatoria} (1666).

### Heidegger: The Fundamental Question

\citeauthor{heidegger1935metaphysics} radicalized Leibniz's question, calling *“Why are there beings at all, and not rather nothing?”* the fundamental question of philosophy itself. But where Leibniz sought an answer, Heidegger insisted the question must be *held open*, our absorption in particular things makes us forget the sheer wonder that anything exists at all.

### Jocaxian: Nothing Has No Rules

A more unconventional argument, associated with the thinker \citeauthor{jocaxiannothing}, inverts the puzzle:

1. Suppose absolutely **nothing** exists, no matter, no laws, no logic.
2. Then there are **no rules preventing** something from arising, because rules are themselves *something*.
3. A state of absolute nothingness is therefore inherently **unstable**: without any prohibition, something can emerge.

Instead of asking “Why something?”, the question becomes: **“What could prevent something from existing?”** And the answer is: *nothing*, because nothingness lacks all causal power. Sustaining a void would itself require a kind of rule, which would already be *something*.

### Religious Readings: Ground, Emanation, and Silence

**Kabbalah.** In Jewish mysticism the primary thing is not the world but **Ein Sof** (Hebrew, "without end"), the boundless Godhead before any self-manifestation, whose radiance is **Ohr Ein Sof**, the infinite light (\cite[Ein Sof]{einsof_wiki}). The finite world then has to be given room: in Isaac Luria's sixteenth-century account the light contracts (tzimtzum), pours into vessels, and the vessels shatter. What remains are the **qlippot** ("shells" or "husks"), the concealment or "other side" of reality (\cite[Qlippoth]{qlippoth_wiki}); one reading makes finitude, and even evil, the residue of a creation that could not contain what entered it.

**Christianity and Islam.** Both traditions argue from the contingency of the world to a necessary creator, and Christianity names the result **creatio ex nihilo**, creation out of nothing; Aquinas gives the classic Latin form (\cite[Aquinas]{aquinas1274summa}). Islamic philosophy reaches a similar conclusion by another route, Avicenna's argument from contingency to a necessary existent, while the doctrine later called "unity of being," associated with Ibn Arabi, sees the world as the self-disclosure of the one reality (\cite[Ibn Arabi]{ibnarabi_wiki}).

**Hinduism.** The Rigveda's **Nasadiya Sukta** (Hymn of Creation) is unusually open: it asks what was before being and non-being, notes that the gods came afterward, and ends by wondering whether even the highest witness knows (\cite[Nasadiya Sukta]{nasadiya_wiki}).

**Buddhism.** The Middle Way takes another path. Nagarjuna argues that things arise only dependently, so there is no self-existent first thing to find; the demand for an ultimate ground becomes a question to be dissolved rather than answered (\cite[Nagarjuna]{nagarjuna150mmk}).

**Daoism.** The Daodejing begins by saying that the Dao which can be named is not the constant Dao, and later gives a genealogy: the Dao produces the One, the One the Two, the Two the Three, and the Three the ten thousand things (\cite[Laozi]{laozi400taoteching}). The world is less deduced from a ground than allowed to unfold.

These perspectives share a recognition that existence is not self-evident, though they answer very differently. Leibniz asks for a sufficient ground; Heidegger preserves the wonder; Jocaxian argues that nothingness cannot hold itself in place. The religious traditions add another axis: some posit an infinite or necessary ground, some picture the world as a self-disclosure or a spontaneous unfolding, and some, like the Buddhist Middle Way, treat the demand for a first cause as a question to be dissolved rather than answered.
</div>

<div class="md" data-depth="100">
## The Development of the Universe and Earth

According to the prevailing cosmological model, the universe began approximately 13.8 billion years ago in an event commonly known as the Big Bang, expanding from an extremely hot, dense state into the vast cosmos we observe today (\cite[Weinberg, 1977]{weinberg1977first}). Within the first few minutes, nucleosynthesis produced the lightest elements, primarily hydrogen and helium. Over hundreds of millions of years, gravity drew matter together to form the first stars and galaxies.

Successive generations of stars forged heavier elements in their cores and dispersed them through supernova explosions, seeding the interstellar medium with the raw materials for planets and, eventually, life. The discovery of the cosmic microwave background radiation provided strong empirical support for this model (\cite[Penzias and Wilson, 1965]{penzias1965measurement}).

<figure>
    <img style="width: 100%; height: auto; display: block;" src="wmap_cmb.png" alt="Full-sky map of the cosmic microwave background temperature fluctuations measured by NASA's Wilkinson Microwave Anisotropy Probe (WMAP)" />
    <figcaption class="md">The \citealternativetitle{wmap_cmb}: the temperature fluctuations of the cosmic microwave background as measured by NASA's Wilkinson Microwave Anisotropy Probe, the earliest direct image of the infant universe roughly 380,000 years after the Big Bang.</figcaption>
</figure>

<figure>
    <img style="width: 70%; height: auto; display: block; margin: 1em auto;" src="universe_radial_budassi.jpg" alt="A logarithmic radial view of the observable universe: the Solar System at the centre, out through the Milky Way and the cosmic web to the cosmic microwave background and the Big Bang at the rim" />
    <figcaption class="md">The \citealternativetitle{budassi_universe_image} (CC BY-SA 3.0): the whole observable universe on a logarithmic radial scale — the Solar System at the centre, the planets and the Oort cloud, the nearest stars, the Milky Way, the neighbouring galaxies and the cosmic web, out to the cosmic microwave background and the Big Bang at the very rim. Source: \citeauthor{budassi_universe_image}, \citeyear{budassi_universe_image}, \citealternativetitle{budassi_universe_image}, Wikimedia Commons.</figcaption>
</figure>

### The Forging of the Elements: From the First Minutes to the Periodic Table

The picture of *how* the matter of the universe became the elements on the periodic table was assembled over more than a century, and its modern form rests on a single, remarkable convergence of nuclear physics and stellar astronomy. In the first few minutes after the Big Bang, the universe was a hot, dense plasma of protons and neutrons. As it expanded and cooled, protons and neutrons fused into the lightest nuclei before the density ever fell low enough for heavier ones to survive. The landmark 1948 calculation of \citeauthorlastnameand{alperbethegamow1948}, the famous "alpha-beta-gamma" paper, first showed that this process could predict the observed abundance of the light elements, and the full modern theory of **Big Bang nucleosynthesis** confirms that within roughly the first twenty minutes the universe had fused about **75% of its mass into hydrogen and 25% into helium-4**, leaving only traces of deuterium, helium-3, and lithium-7 (\cite[Weinberg, 1977]{weinberg1977first}). This is a hard fact about the cosmos: nearly all the hydrogen in every atom on Earth, including the hydrogen in your body and in every drop of water, was made not inside any star but in those first twenty minutes.

Big Bang nucleosynthesis, however, could not make the rest. There is no stable nucleus with five or eight nucleons, a "mass gap" that stalls any chain of fusion beyond helium, so every element from carbon upward had to be forged later, inside stars. That insight was the work of a generation of physicists. In 1939, \citeauthor{bethe1939energy} worked out, in his paper \citetitle{bethe1939energy}, the **carbon-nitrogen-oxygen (CNO) cycle** by which more massive main-sequence stars convert hydrogen into helium — a cycle that Carl Friedrich von Weizsäcker had already derived independently the year before, in 1938. The closely related **proton-proton chain**, dominant in lower-mass stars like the Sun, was worked out by Bethe and Charles Critchfield in that same year. Together these are the two nuclear reaction chains by which stars sustain their luminosity for millions to billions of years; a decade earlier, \citeauthorlastnameand{eddington1926stars} had already argued on purely physical grounds that nuclear fusion was the only way a star could stay hot so long, but it was Bethe — and, for the CNO cycle, Weizsäcker, independently — who supplied the actual nuclear bookkeeping. As a star exhausts its hydrogen, its core contracts and heats until helium ignites. Fusing three helium nuclei into carbon through the unstable intermediate beryllium-8 could only work if carbon-12 possessed a particular excited state; Hoyle calculated this requirement in 1954, and the state was found shortly afterward almost exactly where he had placed it, the **Hoyle state**, a triumph that became one of the great confirmations of the whole theory (\cite[Burbidge et al., 1957]{b2fh1957}). From carbon, a cascade of successive "burning" stages in the most massive stars, carbon burning, neon burning, then onion-skin layers of oxygen and silicon burning, climbs the periodic table up to the iron group.

The iron group marks the absolute wall. Fusing nuclei up to iron *releases* energy; fusing iron *consumes* it, so an iron core cannot power a star. This is why the cosmic abundance of the elements has its deepest peak at iron, and it is the reason a massive star's life ends in a **core-collapse supernova**, a catastrophe whose rebounding shockwave drives a final burst of explosive nucleosynthesis and flings the star's freshly forged material out into space. But iron is not the end of the story: the heaviest elements, the gold, platinum, and uranium, are built by a different mechanism entirely, the **neutron-capture processes**. In the 1957 review that became the founding document of modern nucleosynthesis, \citetitle{b2fh1957}, \citeauthorlastnameand{b2fh1957} laid out both the **s-process** (slow neutron capture, proceeding in the gentle atmospheres of dying red-giant stars) and the **r-process** (rapid neutron capture, demanding the extreme neutron densities of stellar death), a framework first sketched the same year by \citeauthor{cameron1957nucleogenesis}.

The r-process source was a mystery for six decades, until \citeyear{gw170817multimessenger}. On 17 August of that year, the LIGO and Virgo gravitational-wave detectors recorded the inspiral and merger of two neutron stars, the event GW170817, and within seconds a short gamma-ray burst was seen, and within days a glowing debris cloud, a **kilonova**, bloomed and faded in a distant galaxy. Spectral analysis of that glow showed it was powered by the radioactive decay of freshly synthesized heavy elements, and the \citeyear{kasen2017kilonova} analysis concluded that such mergers are a dominant cosmic factory for the r-process elements. In one sentence: the gold in a ring, the platinum in a catalytic converter, and the uranium in the Earth's crust were all forged in the violent collisions of collapsing neutron stars, and we now hold the light of that very violence in hand.

Strip the logic together and a startling fact emerges: **you are made of star stuff**. The iron in your blood was forged in the core of a massive star and scattered by its supernova; the calcium in your bones and the oxygen in your lungs came from the same stellar furnaces; the gold in your body was made when two neutron stars collided; and only the hydrogen was truly primordial, a relic of the first minutes. The silicon, the copper, the gold, and the rare earths of which a modern computer is built all entered the periodic table through these same stellar and supernova forges. No atom in a semiconductor, no metal in a wire bond, no element in the periodic table that a chipmaker uses, was ever made by the Big Bang alone. Every one of them was manufactured inside, or exploded out of, a star.

### The Birth and Death of Stars

Stars are not so much born as *fallen*. They form when a cold, dense region of a **giant molecular cloud**, a vast structure of molecular hydrogen and dust at temperatures near ten kelvin, grows massive enough for its own gravity to overwhelm the pressure of its gas. The criterion for this was worked out by \citeauthor{jeans1902nebula} in 1902: a cloud fragment collapses if it exceeds the **Jeans mass**, a threshold that drops as the gas gets denser and colder, so a cold, dense core is one that is doomed to collapse and make stars. As a core collapses, conservation of angular momentum flings much of its material into a spinning **protoplanetary disk** around a central **protostar**, and the protostar heats under gravity until, after a few hundred thousand years, its core reaches a temperature at which hydrogen fusion ignites and hydrostatic equilibrium is achieved. The star has arrived on the **main sequence**.

The energy source that lets a main-sequence star shine for millions to billions of years is the nuclear fusion that \citeauthorlastnameand{eddington1926stars} first proposed and \citeauthorlastnameand{bethe1939energy} quantified. A star like the Sun fuses about **six hundred billion kilograms of hydrogen every second**, converting a small fraction of that mass into pure energy. When the core hydrogen is gone, the star's fate is set by its mass. A low- to intermediate-mass star swells into a **red giant**, flashes on helium, and finally sheds its outer layers as a **planetary nebula**, leaving behind a **white dwarf**: an Earth-sized ember of carbon and oxygen so dense that a single teaspoon of it would weigh several tonnes. How massive such a remnant can become before electron degeneracy pressure fails is fixed by a limit that \citeauthor{chandrasekhar1935structure} derived in the early 1930s and developed in his 1935 monograph \citetitle{chandrasekhar1935structure}, the **Chandrasekhar limit** of about 1.4 solar masses, a number that also determines when a white dwarf in a binary system can be pushed over the edge and detonate as a Type Ia supernova, one of astronomy's most useful standard candles.

A star massive enough, roughly eight solar masses or more, never settles for a white dwarf. Its core collapses all the way to a **neutron star**, an object about the size of a city yet a full solar mass in weight, so dense that a single cubic centimetre of it weighs billions of tonnes. When such a neutron star spins and sweeps a beam of radiation across us, its emission arrives as a steady, clocklike pulse, and it was precisely this that \citeauthorlastnameand{hewish1968pulsar} reported in 1968 when they detected the first **pulsar**, an object so strange it was jokingly nicknamed "little green men" before the explanation arrived. The most massive cores of all collapse past even this, their gravity so extreme that not even light escapes, into **black holes**: regions bounded by an event horizon whose radius for a stellar mass is only a few kilometres.

None of this was done for us. But the very first stars, the **Population III** generation, which ignited within a few hundred million years of the Big Bang out of pristine hydrogen and helium, did the one thing that made everything possible: they burned, died, and scattered the first heavy elements into the gas, ending the cosmic "dark ages" and reionizing the universe. Only after several generations of stars had lived and died was the interstellar medium rich enough in carbon, oxygen, silicon, iron, and the rest for a planetary system like ours to form at all.

### The Making of Planets

The idea that the Sun and the planets condensed from a single rotating disk of gas and dust is older than modern astronomy. \citeauthor{kant1755heavens}, in his 1755 \citealternativetitle{kant1755heavens}, first proposed that the Solar System had formed by the gravitational settling of a nebula, an idea later given mathematical form by Laplace; it was not until the early 1980s, when disks of gas were directly imaged around young stars, that the **nebular hypothesis** was confirmed as the standard model of planet formation. Our own system began when a fragment of a giant molecular cloud collapsed roughly **4.57 billion years ago** to make a protostar, the Sun, ringed by a hot, dense **protoplanetary disk** of gas and dust. The age of the Solar System is measured by radiometric dating of the oldest solids ever found, the calcium-aluminium-rich inclusions in meteorites, which predate any planet and fix the clock at about 4.57 billion years (\cite[Amelin et al., 2010]{amelin2010solarsystem}).

Within that disk, planets grew by accretion. Microscopic dust grains bumped and stuck into pebbles, pebbles into kilometre-sized **planetesimals**, and planetesimals, by gravity, into **planetary embryos**. The disk's temperature gradient decided everything: inside the **frost line**, a few astronomical units from the young Sun, only metals and silicates could condense, so the inner planets, Mercury, Venus, Earth, and Mars, became small and rocky; beyond it, volatiles such as water ice could freeze out, adding so much solid material that a core could grow to about ten Earth masses and then grab a giant envelope of gas, the mechanism by which **Jupiter and Saturn** assembled in the core-accretion picture (\cite[Amelin et al., 2010]{amelin2010solarsystem}). The terrestrial planets accreted over the first few tens of millions of years; the Earth, our own, is dated to roughly 4.5 billion years (\cite[Allègre et al., 1995]{allegre1995age}). The final architecture, the present spacing and tilts of the giant planets, is thought to have been set by a late dynamical instability that scattered planetesimals inward and stirred the outer disk, the **Nice model** (\cite[Gomes et al., 2005]{gomes2005nice}).

The Earth and the Moon share a violent origin. Tens of millions of years into the Solar System's formation, a Mars-sized protoplanet, conventionally named **Theia**, struck the proto-Earth, and the Moon accreted from the disk of vaporized debris that the impact flung into orbit (\cite[Hartmann and Davis, 1975]{hartmann1975satellite}). A high-energy "giant-impact" version of this scenario, in which the impactor struck near the very end of Earth's accretion, is the best supported today and accounts for the striking isotopic similarity between the Moon and the Earth (\cite[Canup and Asphaug, 2001]{canupasphaug2001moon}).

In its earliest phase, the planet was largely molten, bombarded by debris from the still-forming solar system. Over hundreds of millions of years, the surface cooled to form a solid crust, oceans condensed from outgassed water vapor and delivered by cometary impacts, and plate tectonics began reshaping the surface in a process that continues to this day. The **Late Heavy Bombardment**, a sustained wave of impacts ending roughly 3.8 billion years ago, is associated in the Nice model with the final migration of the giant planets, though whether it was a true spike or a sampling artefact of the craters we can see is still debated; it marked the transition to a more stable planetary environment in which life could take hold (\cite[Gomes et al., 2005]{gomes2005nice}).

### Earth's Habitability: The Magnetic Shield, the Atmosphere, and the Oxygen

No air to breathe, no ozone to screen the Sun's ultraviolet light, no carbon to bind together into the proteins, sugars, and fats that every living cell is built from — without a planet-sized magnetic field, a thick atmosphere, and a continuous biological pump to keep its composition stable, none of the displaced prerequisites catalogued above could ever have been assembled. Each of those three is a prerequisite for the next, and none of them was discovered in the obvious order.

**The Magnetic Shield.** The Earth as a whole magnet was established first. \citeauthor{gilbert1600magnete}, in his 1600 \citealternativetitle{gilbert1600magnete}, spent eighteen years cutting spherical lodestones, mounting them with tiny compass needles, and showing that the resulting "dip" of the needle increased toward the poles in exactly the way a real compass does on the surface of the Earth. His conclusion — *magnus magnes ipse est globus terrestris*, the Earth itself is a great magnet — refuted the two older theories that had competed for centuries: that the compass was pulled toward a supposed lodestone mountain at the north pole, or toward Polaris itself (\cite[Gilbert, 1600]{gilbert1600magnete}). Gilbert also coined the terms *electric attraction*, *electric force*, and *magnetic pole*, and gave us the Neo-Latin *electricus* (from the Greek word for amber), from which the English *electric* — and, in 1646, Thomas Browne's *electricity* — would follow.

But a single magnet does not by itself explain why the needle wanders as one sails across the Atlantic. \citeauthor{halley1692magnetic}, commanding the Royal Navy pink *Paramour* across two scientific voyages (1698–1700), produced the first *chart of magnetic variation* — lines of equal compass declination drawn across the ocean — and published them as the \citealternativetitle{halley1692magnetic}. His 1692 paper, which proposed concentric shells inside the Earth carrying their own magnetic poles to explain the variation, was wrong in its mechanism but right in its diagnosis: the field is not that of a perfect dipole, and its changes over decades and centuries are real. The geodynamo — electric currents driven by the convection of molten iron and nickel in the outer core — was not identified as the mechanism until the twentieth century (\cite[Earth's magnetic field (Wikipedia contributors, 2026)]{magnetic_field_wiki}).

What the magnetosphere buys life is shelter from the solar wind — the stream of charged particles flowing outward from the Sun at roughly a million miles an hour. Without a magnetic field to deflect them, those particles would strike the upper atmosphere directly and slowly strip it away. The cleanest natural experiment is **Mars**: planetary probes measured its crustal remanent magnetism and found that its dynamo shut down about four billion years ago, after which the solar wind stripped the planet's atmosphere within a few hundred million years (\cite[Magnetosphere (Wikipedia contributors, 2026)]{magnetosphere_wiki}). Earth, with its still-active dynamo, kept its envelope — and that envelope is what made the next two pieces possible.

**The Three Atmospheres.** A planet's air is not a single thing; it changes in stages, and each stage leaves a different chemical fingerprint. The Earth's *primordial* atmosphere, captured from the solar nebula as the planet accreted, was a thin envelope of hydrogen and helium — the same mix that Jupiter and Saturn still hold today. But hydrogen and helium are so light, and the Earth's gravity so weak, that solar heat and the solar wind stripped them away within the first hundred million years. The *second* atmosphere, the one that stayed, was outgassed from the rock: water vapor (H₂O), carbon dioxide (CO₂), nitrogen (N₂), and sulfur dioxide (SO₂) belched from volcanoes over hundreds of millions of years (\cite[Atmosphere of Earth (Wikipedia contributors, 2026)]{atmosphere_wiki}). As the planet cooled, the water vapor condensed into oceans, and the CO₂ dissolved in rainwater, weathered silicates, and was buried as carbonate rock — a weathering cycle that also acted as a thermostat and kept the early Earth from freezing despite the **faint young Sun**, which was then only about seventy percent as luminous as today. Nitrogen, chemically inert and not removed by weathering, accumulated and stayed.

The *third* atmosphere is the one we breathe, and it is biologically constructed. Cyanobacteria evolved chlorophyll-based photosynthesis — the only known process that splits water and releases free oxygen (O₂) as a waste product — and the oxygen they pumped out, once the ocean's dissolved iron and sulfur were saturated, began to accumulate in the air around 2.4 billion years ago in the **Great Oxidation Event** (\cite[Great Oxidation Event (Wikipedia contributors, 2026)]{goe_wiki}). The geological fingerprint of that transition is the disappearance of *mass-independent sulfur fractionation*: a photochemical process that occurs only in atmospheres with very little oxygen and no ozone shield. The components of air themselves were isolated and named in the late eighteenth century, but the *agent* that drives the cycle — plants — was the first to be experimentally investigated, more than a century before the gas itself was identified.

**Plants Make the Air: The Discovery of Photosynthesis.** The chain runs from 1648 to 1804. The earliest experiment belongs to \citeauthor{helmont1648ortus}, whose \citealternativetitle{helmont1648ortus} was published posthumously in 1648. Van Helmont weighed a two-hundred-pound willow shoot, planted it in a weighed tub of dried soil, and watered it for five years with nothing but rainwater. At the end the willow weighed one hundred and sixty-four pounds more, the soil had lost only two ounces, and van Helmont concluded that the plant's mass had come from water alone (\cite[van Helmont, 1648]{helmont1648ortus}). He had also coined the word *gas* (from the Greek *chaos*) for substances like the "gas sylvestre" (CO₂) given off by burning charcoal — the first identification of carbon dioxide, though he did not know what it was.

The quantitative next step came from \citeauthor{hales1727vegetable}, whose 1727 \citealternativetitle{hales1727vegetable} introduced the *pneumatic trough*, the apparatus by which gases could for the first time be collected over water and weighed. Hales showed that plants both absorb and emit gases through their leaves, and — the first written guess at photosynthesis — wrote that *"plants very probably draw through their leaves some part of their nourishment from the air"* (\cite[Hales, 1727]{hales1727vegetable}). The gases themselves would not be isolated until a generation later: \citeauthor{black1756fixedair} identified *fixed air* (CO₂) in 1756 (\cite[Black, 1756]{black1756fixedair}), and \citeauthor{priestley1771airs} isolated *dephlogisticated air* (O₂) on 1 August 1774 by focusing sunlight on mercuric oxide (\cite[Priestley, 1772]{priestley1771airs}). \citeauthor{scheele1777airfire}, working independently in a Swedish pharmacy, had isolated the same gas by 1771 but did not publish until 1777 (\cite[Scheele, 1777]{scheele1777airfire}), losing the priority race by a few years. The name *oxygen* was coined in 1777 by \citeauthor{lavoisier1789traite}, who also gave the modern quantitative analysis of air (\cite[Lavoisier, 1789]{lavoisier1789traite}).

The synthesis — the recognition that **light + green tissue + CO₂ → O₂** — belongs to \citeauthor{ingenhousz1779experiments}, who in 1779 ran more than five hundred experiments in a rented house at Southall Green and published them as \citealternativetitle{ingenhousz1779experiments}. Ingenhousz showed three things Priestley had missed: that only the *green* parts of the plant produce the gas, that light is *required*, and that the plant emits CO₂ rather than O₂ in the dark (\cite[Ingenhousz, 1779]{ingenhousz1779experiments}). The first of these — that the seat of the reaction is the green pigment — was confirmed anatomically a generation later when \citeauthor{senebier1783recherches}, in his 1783 *Recherches sur l'influence de la lumière solaire*, demonstrated that the plant *consumes* CO₂ (*air fixe*) and *releases* O₂ (*air pur*) in proportion, and that the green fleshy *parenchyma* of the leaf is the site of the reaction (\cite[Senebier, 1783]{senebier1783recherches}). The mass-balance completion of van Helmont's puzzle came from \citeauthor{desaussure1804recherches}, whose 1804 *Recherches chimiques sur la végétation* showed that the carbon fixed into plant dry mass comes from atmospheric CO₂, not from water, and that the ratio of CO₂ consumed to O₂ released is approximately one to one (\cite[de Saussure, 1804]{desaussure1804recherches}).

This is the chain that makes a food chain possible. Plants, the only large-scale organisms that can fix inorganic carbon into organic compounds using sunlight, are the entry point of the **carbon cycle**: every calorie in every animal's body is, ultimately, sunlight that a plant captured and stored as chemical energy. The CO₂ that animals exhale by burning that energy returns to the atmosphere for the plants to fix again, completing a loop that has been running for at least three and a half billion years. Strip plants out of the system and the loop closes down; strip the atmosphere out and the plants have no carbon to fix; strip the magnetic field out and the atmosphere itself is stripped away by the solar wind within a few hundred million years. None of the three alone is sufficient; all three together are necessary.

### The Moon, Jupiter, and the Shielding Myth

The Moon and the giant planets are routinely called Earth's bodyguards. The evidence is more interesting: the Moon steadied our tilt and stirred the tides, while Jupiter filters some impactors and feeds others into the inner Solar System.

**The Moon: a stabiliser, not a shield.** Born in the giant impact described above, the Moon raises gravitational tides on Earth and steadies its axial tilt. \citeauthor{laskar1993obliquity} found that the present obliquity remains within about ±1.3° of its 23.3° mean, whereas a moonless Earth could enter a chaotic zone spanning nearly 0° to 85° (\cite[Laskar et al., 1993]{laskar1993obliquity}). Later simulations with an improved model found smaller but still substantial moonless variations of roughly 20–25° (\cite[Lissauer et al., 2012]{lissauer2012moonless}); the Moon is therefore a major climate stabiliser rather than a simple switch between life and no life. Earth's tidal rhythmites also record the lunar brake: around 620 million years ago a year held about 400 solar days, compared with 365 today (\cite[Williams, 2000]{williams2000rotation}). Stronger early tides produced wet–dry cycles on tidal flats, a proposed setting for concentrating and joining prebiotic molecules (\cite[Lathe, 2004]{lathe2004tidal}), though this remains a hypothesis, not a demonstrated origin of life. The Moon itself is far too small and distant to intercept a meaningful share of asteroids aimed at Earth.

**Jupiter: filter, not wall.** The popular image of Jupiter as a cosmic vacuum cleaner is only half true. Numerical integrations show that a Jupiter-like planet can significantly enhance the impact rate of main-belt asteroids on Earth (\cite[Horner and Jones, 2008]{hornerjones2008asteroids}) and can greatly increase the flux from Centaurs and short-period comets (\cite[Horner and Jones, 2009]{hornerjones2009centaurs}). For long-period comets from the Oort cloud, by contrast, a Jupiter-mass planet lowers the impact rate, and the flux is greatest when no giant planet is present (\cite[Horner et al., 2010]{hornerjones2010oort}). Jupiter is therefore a filter: it deflects some comets outward, sends others inward with its resonances, and helps deliver asteroids from the belt. Giant-planet migration also caused early bombardment: a destabilised E-belt beyond Mars produced about 70 Chicxulub-sized or larger craters on Earth and 4 on the Moon between 1.7 and 3.7 billion years ago in one model (\cite[Bottke et al., 2012]{bottke2012archaean}).

<div class="image-row">
    <figure>
        <img src="fullmoon2010.jpg" alt="Full Moon photographed from Earth, showing dark maria and bright cratered highlands" />
        <figcaption class="md">The \citealternativetitle{img_fullmoon2010} (Gregory H. Revera, CC BY-SA 3.0): the Moon, Earth's stabilising tidal partner and the scar of a giant impact. Source: \citeauthor{img_fullmoon2010}, \citeyear{img_fullmoon2010}, \citealternativetitle{img_fullmoon2010}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="jupiter_hubble2014.jpg" alt="Full-disc Hubble image of Jupiter showing its banded atmosphere and Great Red Spot" />
        <figcaption class="md">The \citealternativetitle{img_jupiter_hubble2014} (NASA, ESA, and A. Simon, Goddard Space Flight Center; public domain): Jupiter, whose gravity perturbs asteroid and comet orbits in both directions. Source: \citeauthor{img_jupiter_hubble2014}, \citeyear{img_jupiter_hubble2014}, \citealternativetitle{img_jupiter_hubble2014}, Wikimedia Commons.</figcaption>
    </figure>
</div>

### The Development of Life

The origin of life on Earth remains one of the most profound questions in science. The trajectory from the first self-replicating molecule to the human brain that wrote the Transformer paper spans roughly 4 billion years, and each milestone in that trajectory is a *displaced prerequisite*: a biological fact that no one intended to contribute to computation, yet without which no substrate for thought, no eye to read a screen, and no hand to type a prompt would exist.

**Before the Cell: From Chemistry to the First Self-Replicator.** None of the milestones that follow are, strictly speaking, the origin of life. The rock record begins at the first *cell*, but the transition from non-living chemistry to biology happened earlier, and it left no fossils behind. The problem, as \citeauthorlastnameand{orgel1973molecularevolution} set it out in \citeyear{orgel1973molecularevolution}, is a chicken-and-egg: every modern cell runs on three mutually interdependent macromolecules, DNA, RNA, and protein, and none of them can be made, read, or copied without the others. Life therefore could not have appeared in its present form; something simpler must have come first. The question had a poetic early form. In an 1871 letter to Joseph Dalton Hooker, \citeauthorlastnameand{darwin1871warmpond} speculated that if, "in some warm little pond with all sorts of ammonia and phosphoric salts … in it," a protein compound were "chemically formed, ready to undergo still more complex changes," then, "oh what a big if," the next steps might follow (\cite[Darwin, 1871]{darwin1871warmpond}).

**The Primordial Soup and Prebiotic Synthesis: about 4.2–3.8 Billion Years Ago.** By the 1920s the speculation had hardened into a hypothesis. \citeauthorlastnameand{oparin1936origin}, in \citealternativetitle{oparin1936origin} (\citeyear{oparin1936origin}), and independently \citeauthorlastnameand{haldane1929origin}, in his \citeyear{haldane1929origin} essay "The Origin of Life" in *The Rationalist Annual*, both argued that the young Earth's reducing atmosphere and its vast, slowly cooling ocean together made one enormous chemical laboratory: energy from lightning, ultraviolet radiation, and volcanism would drive simple inorganic gases into progressively more complex organic molecules, which would accumulate in the ocean until, by chance, some self-maintaining cycle appeared (\cite[Haldane, 1929]{haldane1929origin}). This "primordial soup" could not be tested for three decades. Then, in \citeyear{miller1953aminoacids}, a graduate student named \citeauthorlastnameand{miller1953aminoacids}, working under Nobel laureate Harold Urey, who insisted on taking no credit for the result, bottled a model of the early Earth and ran it for a week. A sealed loop of methane, ammonia, and hydrogen was boiled and struck by a continuous electric spark; the condensate that trickled back into the "ocean" came out a deep red, and paper chromatography found five amino acids in it, glycine and the two alanines, plus, more tentatively, aspartic and aminobutyric acid (\cite[Miller, 1953]{miller1953aminoacids}).

<figure>
    <img style="width: 62%; height: auto; display: block; margin: 1em auto;" src="miller_urey_apparatus.png" alt="Schematic of the Miller–Urey apparatus: a sealed loop in which a prebiotic atmosphere of methane, ammonia and hydrogen is boiled, struck by an electric spark, and condensed back into a primitive ocean" />
    <figcaption class="md">The \citealternativetitle{img_miller_urey_apparatus} (CC BY-SA 3.0): the Miller–Urey apparatus — a closed loop of methane, ammonia and hydrogen, boiled and struck by an electric arc, whose condensate turned out to contain amino acids. Source: \citeauthor{img_miller_urey_apparatus}, \citeyear{img_miller_urey_apparatus}, \citealternativetitle{img_miller_urey_apparatus}, Wikimedia Commons.</figcaption>
</figure>

The apparatus looked like science fiction; the chemistry inside it was ordinary. The spark tore methane and nitrogen apart into radicals that recombined into **hydrogen cyanide (HCN)** and aldehydes such as formaldehyde; in the water, HCN plus an aldehyde then ran a non-enzymatic **Strecker synthesis** to yield amino acids, while formaldehyde condensed through a **formose** reaction toward the sugar ribose (\cite[Cleaves, 2012]{cleaves2012prebiotic}). The same logic reached the other building blocks. In \citeyear{oro1961adenine}, \citeauthorlastnameand{oro1961adenine} cooked concentrated HCN in water and pulled the nucleobase **adenine** out of the resulting slurry, a pentamer of hydrogen cyanide (\cite[Oró, 1961]{oro1961adenine}). Nor was the chemistry confined to Earth: in \citeyear{orgelparris1979murchison}, \citeauthorlastnameand{orgelparris1979murchison} reported that the Murchison meteorite, which fell in Australia in 1969, carried a rich, partly extraterrestrial suite of amino acids, evidence that the raw materials of life can be delivered from space as well as synthesised in situ (\cite[Orgel and Parris, 1979]{orgelparris1979murchison}). (Modern geochemistry has complicated the exact atmosphere — early Earth was probably CO₂- and N₂-rich, not the CH₄–NH₃ of the 1953 flask — but the core lesson survives: given reducing chemistry and a steady energy flux, the monomers of life form on their own \cite[Cleaves, 2012]{cleaves2012prebiotic}.)

**The RNA World: When One Molecule Was Both Program and Machine.** The soup supplies monomers, but monomers do not make life. What life needs, above all, is a molecule that can (i) store information, (ii) copy itself, and (iii) catalyse the reactions of its own copying. The RNA world hypothesis, first articulated by Alexander Rich in 1962 and named by \citeauthorlastnameand{gilbert1986rnaworld} in \citeyear{gilbert1986rnaworld}, proposes that all three jobs were once done by a single molecule: RNA (\cite[Gilbert, 1986]{gilbert1986rnaworld}). RNA is DNA's near-twin, so it can carry a sequence and act as a template; and, crucially, it can fold into shapes that behave as enzymes. That last point was not an inference but a discovery, and it came as a shock, because enzymes were *defined* to be protein. In 1982, Thomas Cech's group, chasing the protein enzyme that spliced the *Tetrahymena* ribosomal RNA and never finding it, reported that the intervening RNA sequence simply cut itself out — no protein in the mixture (\cite[Kruger et al., 1982]{kruger1982selfsplicing}). Almost at the same time, \citeauthorlastnameand{altman1976rnasep} at Yale showed that the "enzyme" RNase P was in fact catalysed by its own RNA subunit (\cite[Altman and Polisky, 1976]{altman1976rnasep}). For this "discovery of the catalytic properties of RNA," Cech and Altman shared the \citeyear{nobel1989cechantman} Nobel Prize in Chemistry (\cite[Nobel Prize in Chemistry, 1989]{nobel1989cechantman}).

The hypothesis's weak flank was always whether RNA's building blocks are prebiotically accessible, and it kept getting patched. In \citeyear{sutherland2009pyrimidine}, Sutherland's Manchester group built the pyrimidine nucleotides cytidine and uridine from small two- and three-carbon fragments (glycolaldehyde, cyanamide, cyanoacetylene) in a coupled pathway that also delivered enantiopure ribose (\cite[Powner et al., 2009]{sutherland2009pyrimidine}). And in \citeyear{horning2016rpr}, in-vitro evolution produced the 24-3 polymerase ribozyme, an RNA enzyme that copies a wide range of RNA templates, a first RNA-only version of the polymerase chain reaction (\cite[Horning et al., 2016]{horning2016rpr}).

<figure>
    <img style="width: 34%; height: auto; display: block; margin: 1em auto;" src="hammerhead_ribozyme.png" alt="Three-dimensional structure of the hammerhead ribozyme, one of the small self-cleaving RNA enzymes that demonstrated RNA can act as a catalyst" />
    <figcaption class="md">The \citealternativetitle{img_hammerhead_ribozyme} (CC BY-SA 3.0): the hammerhead ribozyme, one of the small self-cleaving RNA enzymes whose discovery showed that RNA, and not only protein, can be an enzyme. Source: \citeauthor{img_hammerhead_ribozyme}, \citeyear{img_hammerhead_ribozyme}, \citealternativetitle{img_hammerhead_ribozyme}, Wikimedia Commons.</figcaption>
</figure>

**Getting From Molecules to a System: Metabolism, Hypercycles, and Protocells.** Replication-first (an RNA world) and metabolism-first are the two poles, and the field is not settled between them. \citeauthorlastnameand{wachtershauser1988} took the opposite tack: life began not with a molecule but with a *network*, a set of inorganic, metal-sulfide-catalysed reactions that were autocatalytic even before any membrane existed (\cite[Wächtershäuser, 1988]{wachtershauser1988}). If replication is the essence, the formal problem is that a self-replicator that copies itself too imperfectly dilutes its own information away, an **error threshold** that \citeauthorlastnameand{eigen1971selforganization} quantified in \citeyear{eigen1971selforganization} and that marks the boundary between an evolving *quasispecies* and its collapse into noise (\cite[Eigen, 1971]{eigen1971selforganization}). \citeauthorlastnameand{eigen1978hypercycle} argued that a *single* molecule cannot reliably cross that threshold: several short replicators that catalyse each other's copying in a closed loop, a **hypercycle**, can pool their information and climb the threshold together (\cite[Eigen and Schuster, 1978]{eigen1978hypercycle}). \citeauthorlastnameand{ganti2000chemoton} formalised the minimal self-sustaining unit, the **chemoton**, as a coupled pair of a metabolism and a self-reproducing information network (\cite[Gánti, 2000]{ganti2000chemoton}). Whichever molecule won the replication race, the next physical demand was a *boundary*: a compartment that kept the chemistry together. Lipid vesicles and **coacervates** meet that demand, and in \citeyear{smith2010coacervate} \citeauthorlastnameand{smith2010coacervate} showed that coacervate droplets can concentrate reactants and convert a nutrient flux into growth, a concrete working model of a **protocell** (\cite[Smith and Szostak, 2010]{smith2010coacervate}) \cite[for the general notion of a protocell]{protocell_wiki}.

**The Code Freezes, and the First Cell Appears.** The transition from chemistry to biology is not a single event but a threshold crossed, after which Darwinian evolution takes over. The most striking fossil of that threshold is the **genetic code**. \citeauthorlastnameand{crick1968code} argued in \citeyear{crick1968code} that the code's present, near-universal, degenerate form is a **frozen accident**: once the translation machinery had evolved around a particular mapping of codons to amino acids, the mapping could no longer be altered without breaking everything that depended on it, so the first code that worked got locked in for good (\cite[Crick, 1968]{crick1968code}). That is the same logic as a legacy software interface that can never be redesigned because an ecosystem has grown on top of it. When a compartment enclosed a self-replicating, catalytic, energy-consuming network, the chemistry became an *organism*, and that organism is what the rocks first caught. What follows is therefore not the beginning of life but the beginning of life's *observable* record: the first cells.

**The First Cells: 3.8–3.5 Billion Years Ago.** The earliest secure evidence for life on Earth is geological, not morphological. In 1980, \citeauthorlastnameand{walter1986stromatolites} reported stromatolites 3,400–3,500 million years old from the North Pole area of the Dresser Formation in the Pilbara craton, Western Australia: layered, millimetre-scale laminations produced only by the mat-like growth of microbial communities, the fossil descendants of modern stromatolites. Seven years earlier, a bolder claim had appeared: \citeauthorlastnameand{cloud1973isotope} argued in \citeyear{cloud1973isotope} that carbon-isotope fractionation in 3,800-million-year-old graphite from the Isua supracrustal belt in Greenland recorded the metabolic signature of living organisms. That particular claim has since been contested, but the broader conclusion, that life was present on Earth by at least 3.5 Ga, is now secure. In \citeyear{vankranendonk2016microbial}, \citeauthorlastnameand{vankranendonk2016microbial} described 3,700-million-year-old filamentous microfossils and spheroidal cells from the Dresser Formation, pushing the secure morphological record back a further 200 million years.

<figure>
    <img style="width: 100%; height: auto; display: block;" src="stromatolite_sharkbay.png" alt="Living stromatolites in Shark Bay, Western Australia, the modern descendants of the microbial mats that laid down the oldest fossils of life" />
    <figcaption class="md">The \citealternativetitle{img_stromatolite_sharkbay} (CC BY 4.0): living stromatolites in Shark Bay, Western Australia — modern microbial mats in the same form that, in their 3.5-billion-year-old fossil descendants, provide the oldest secure evidence of life on Earth. Source: \citeauthor{img_stromatolite_sharkbay}, \citeyear{img_stromatolite_sharkbay}, \citealternativetitle{img_stromatolite_sharkbay}, Wikimedia Commons.</figcaption>
</figure>

What were these first organisms? They were prokaryotes, single-celled organisms without a membrane-bound nucleus, and they were almost certainly anaerobic, metabolizing in an atmosphere that contained essentially no free oxygen. The reconstruction of the **Last Universal Common Ancestor (LUCA)**, the most recent organism from which all extant life descends, has become a precise molecular exercise. \citeauthorlastnameand{woese1977phylogenetic} in \citeyear{woese1977phylogenetic} used 16S ribosomal RNA sequences to root the tree of life, revealing three primary kingdoms rather than two; \citeauthorlastnameand{woese1990domains} formalized the three-domain system (Archaea, Bacteria, Eucarya) in \citeyear{woese1990domains} \cite{woese1990domains}. In \citeyear{weiss2016luca}, \citeauthorlastnameand{weiss2016luca} and colleagues reconstructed approximately 355 gene families that LUCA must have possessed, painting a picture of a thermophilic, hydrogen-metabolizing organism living near hydrothermal vents.

**The Great Oxidation Event: about 2.4 Billion Years Ago.** For the first two billion years of life's history, Earth's atmosphere and oceans were reducing, rich in hydrogen, methane, and dissolved iron, and essentially oxygen-free. The transition to an oxygenated atmosphere, the **Great Oxidation Event (GOE)**, was driven by the photosynthetic activity of cyanobacteria, whose oxygen, initially consumed by dissolving oceanic iron, eventually began to accumulate. The primary evidence is the disappearance of **mass-independent sulfur isotope fractionation** (S-MIF), a photochemical process that ceases once atmospheric oxygen exceeds a few hundred parts per million. \citeauthorlastnameand{frei2009chromium} showed in \citeyear{frei2009chromium} that chromium isotope ratios in banded iron formations record pre-GOE oxygen pulses as early as 3.5 Ga, indicating that cyanobacterial oxygen production began far earlier than the GOE itself, but was consumed by the vast reducing capacity of the oceans. \citeauthorlastnameand{canfield2011ferruginous} argued that the dominant ocean state from 3.5 to 1.8 Ga was not anoxic but **ferruginous**, anoxic but iron-rich, a condition that explains both the banded iron formations and the long delay between the onset of oxygenic photosynthesis and the GOE. The GOE was, in effect, a biological extinction event: it poisoned most of the existing anaerobic biosphere, but it also unlocked the energy yields of aerobic respiration, roughly eighteen times more efficient than anaerobic metabolism, setting the stage for the complexity that followed.

**The First Eukaryotes: about 2.0–1.0 Billion Years Ago.** The transition from prokaryotic to eukaryotic cells, the acquisition of a membrane-bound nucleus, mitochondria, and the endomembrane system, is the single most important cellular transition in the history of life, because it is the prerequisite for multicellularity, and multicellularity is the prerequisite for the brain. The oldest unambiguous eukaryotic fossil is *Bangiomorpha pubescens*, a 1.05-billion-year-old red alga described by \citeauthorlastnameand{butterfield2000bangiomorpha} in \citeyear{butterfield2000bangiomorpha}: a simple multicellular organism with a thickened cell wall, which is also the earliest evidence for eukaryotic sex. Biomarker evidence (24-methylcholestane, a sterol found only in eukaryotes) pushes the origin of eukaryotes back to at least 2.2 Ga.

**The First Multicellular Organisms: about 2.1–1.56 Billion Years Ago.** In \citeyear{elalbani2010gabon}, \citeauthorlastnameand{elalbani2010gabon} described large colonial filaments, up to five centimetres in diameter, from the 2.1-billion-year-old Francevillian Group in Gabon. The structures show evidence of coordinated growth and division of labor among cells, and their existence implies that local oxygen levels, even if the global atmosphere was still anoxic, were sufficient to support multicellular metabolism. In \citeyear{zhu2016multicellular}, \citeauthorlastnameand{zhu2016multicellular} reported decimetre-scale multicellular eukaryotic fossils from the 1.56-billion-year-old Gaoyuzhuang Formation in North China, demonstrating that large, complex eukaryotic multicellularity preceded the Cambrian Explosion by over a billion years.

**The Ediacaran Fauna: 571–538 Million Years Ago.** After a long interval in which the fossil record is dominated by microbial mats and simple algae, a remarkable array of large, soft-bodied, morphologically novel organisms appeared in the late Ediacaran period. \citeauthorlastnameand{sprigg1947ediacara} in \citeyear{sprigg1947ediacara} first described the Ediacara fauna from the Ediacara Hills of South Australia: jellyfish-like, frond-like, and quilted organisms with no clear affinity to any living phylum.

<div class="image-row">
    <figure>
        <img src="charnia_masoni.jpg" alt="Charnia masoni, a frond-like Ediacaran organism from the 560-million-year-old Holbrook Limestone of Charnwood Forest, England" />
        <figcaption class="md">The \citealternativetitle{img_charnia_masoni} (CC BY-SA 3.0): <em>Charnia masoni</em>, a frond-like Ediacaran organism from Charnwood Forest, England, one of the icons of the first large soft-bodied life. Source: \citeauthor{img_charnia_masoni}, \citeyear{img_charnia_masoni}, \citealternativetitle{img_charnia_masoni}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="kimberella_quadrata.jpg" alt="Kimberella, a quilted Ediacaran organism from the White Sea in Russia, proposed to be one of the earliest bilaterian animals" />
        <figcaption class="md">The \citealternativetitle{img_kimberella_quadrata} (CC BY-SA 4.0): <em>Kimberella</em>, a quilted Ediacaran animal from the White Sea, Russia, proposed by Fedonkin and Waggoner (\citeyear{fedonkin1997kimberella}) to be one of the earliest bilaterians. Source: \citeauthor{img_kimberella_quadrata}, \citeyear{img_kimberella_quadrata}, \citealternativetitle{img_kimberella_quadrata}, Wikimedia Commons.</figcaption>
    </figure>
</div>

Among the most enigmatic of these is *Dickinsonia*, a flat, bilaterally symmetric, ribbed organism up to 40 centimetres long, found on four continents. For decades its biological affinity was unknown: a fungus, a mat, a protist, or an animal? In \citeyear{bobrovskiy2018dickinsonia}, \citeauthorlastnameand{bobrovskiy2018dickinsonia} analysed cholesteroid lipids, specifically the sterol **cholestanol**, preserved in 558-million-year-old *Dickinsonia* fossils from the White Sea in Russia. Cholestanol is synthesized only by animals; its presence in the fossil tissue, in the correct concentration range and absent from the surrounding rock, established *Dickinsonia* as a metazoan. This made *Dickinsonia* one of the earliest known animals, predating the Cambrian Explosion by more than 20 million years.

<figure>
    <img style="width: 100%; height: auto; display: block;" src="dickinsonia_costata.jpg" alt="Dickinsonia costata, a flat, bilaterally symmetric, ribbed Ediacaran organism, one of the largest and most enigmatic fossils of the late Precambrian" />
    <figcaption class="md">The \citealternativetitle{img_dickinsonia_costata} (CC BY-SA 3.0): <em>Dickinsonia costata</em>, the flat, ribbed Ediacaran animal whose animal identity was confirmed in \citeyear{bobrovskiy2018dickinsonia} by the animal-specific sterol cholestanol preserved in its fossils. Source: \citeauthor{img_dickinsonia_costata}, \citeyear{img_dickinsonia_costata}, \citealternativetitle{img_dickinsonia_costata}, Wikimedia Commons.</figcaption>
</figure>

*Otavia antiqua*, a sponge-like organism from 760-million-year-old Namibian rocks, was reported by \citeauthorlastnameand{brain2012otavia} in \citeyear{brain2012otavia} as the oldest known animal. That claim has since been contested: \citeauthorlastnameand{antcliffe2014otavia} argued that the structures are non-biological concretions. The 760 Ma claim therefore remains open, while the *Dickinsonia* result at 558 Ma is the strongest currently defensible biomarker evidence for animals.

\citeauthorlastnameand{brocks2017rise} provided the broader context in \citeyear{brocks2017rise}: biomarker evidence (dinosterane, a steroid made only by dinoflagellate and related algae; and cholesterane, an animal sterol) from Cryogenian sediments indicates that the rise of eukaryotic algae and the emergence of animals were coupled, with animals appearing in the Ediacaran, roughly 635–539 Ma.

**The Cambrian Explosion: about 538 Million Years Ago.** The Ediacaran fauna was abruptly replaced, within a few million years, by the first appearance of nearly all modern animal phyla: arthropods, molluscs, chordates, echinoderms, annelids, and the rest. This rapid diversification, the **Cambrian Explosion**, is the single most dramatic event in the history of animal life.

The original description of the best-preserved Cambrian fauna came from \citeauthorlastnameand{walcott1911burgess} in \citeyear{walcott1911burgess}, who excavated the **Burgess Shale** in the Canadian Rockies and described over 70 species, including the strange *Anomalocaris*, *Opabinia*, and the chordate *Pikaia*. Walcott interpreted most of the fauna as phyllopod crustaceans, a reading that persisted for decades. In \citeyear{whittington1979burgess}, \citeauthorlastnameand{whittington1979burgess} re-examined the fossils with modern techniques and revealed a fauna of extraordinary morphological disparity, including animals with no living relatives, and established the Burgess Shale as the type locality for the Cambrian Explosion.

<div class="image-row">
    <figure>
        <img src="anomalocaris_canadensis.png" alt="Anomalocaris canadensis, the metre-long apex predator of the Cambrian Burgess Shale, with its ringed mouthparts and paired frontal appendages" />
        <figcaption class="md">The \citealternativetitle{img_anomalocaris_canadensis} (CC BY 4.0): <em>Anomalocaris canadensis</em>, the metre-long Cambrian apex predator with ringed mouthparts and frontal appendages, with no living relatives. Source: \citeauthor{img_anomalocaris_canadensis}, \citeyear{img_anomalocaris_canadensis}, \citealternativetitle{img_anomalocaris_canadensis}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="burgess_shale_fossils.jpg" alt="An assortment of Burgess Shale fossils from the Middle Cambrian of the Canadian Rockies, showing the extraordinary morphological diversity of the Cambrian Explosion" />
        <figcaption class="md">The \citealternativetitle{img_burgess_shale_fossils} (CC BY 2.0): a selection of Middle Cambrian fossils from the Burgess Shale, the type locality for the Cambrian Explosion, where the first appearance of most modern animal body plans is preserved in fine detail (\cite[Whittington, 1979]{whittington1979burgess}). Source: \citeauthor{img_burgess_shale_fossils}, \citeyear{img_burgess_shale_fossils}, \citealternativetitle{img_burgess_shale_fossils}, Wikimedia Commons.</figcaption>
    </figure>
</div>

The Chinese **Chengjiang lagerstätte**, described in the early 2000s, extended the story: \citeauthorlastnameand{shu2001chengjiang} reported primitive deuterostomes, including the tailed chordate *Vetulicola*, from the 518-million-year-old Chengjiang biota in Yunnan; \citeauthorlastnameand{hou2003chengjiang} provided the comprehensive description of the fauna as the oldest known preserved animal community.

<div class="image-row">
    <figure>
        <img src="vetulicola_cuneatus.jpg" alt="Vetulicola cuneatus, a primitive deuterostome from the Chengjiang biota, with a body plan that predates the clear split between the two major groups of animals" />
        <figcaption class="md">The \citealternativetitle{img_vetulicola_cuneatus} (CC BY-SA 4.0): <em>Vetulicola cuneatus</em>, a primitive deuterostome from the Chengjiang biota, one of the earliest animals on the lineage leading to the chordates (\cite[Shu et al., 2001]{shu2001chengjiang}). Source: \citeauthor{img_vetulicola_cuneatus}, \citeyear{img_vetulicola_cuneatus}, \citealternativetitle{img_vetulicola_cuneatus}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="hallucigenia_smithsonian.jpg" alt="Hallucigenia sparsa, a bizarre lobopodian from the Cambrian, preserved with its four rows of spines that made it look 'upside down' when first reconstructed" />
        <figcaption class="md">The \citealternativetitle{img_hallucigenia_smithsonian} (Public Domain): <em>Hallucigenia sparsa</em>, a lobopodian from the Cambrian whose four rows of spines led Walcott to mount it "upside down" before its true orientation was recognized. Source: \citeauthor{img_hallucigenia_smithsonian}, \citeyear{img_hallucigenia_smithsonian}, \citealternativetitle{img_hallucigenia_smithsonian}, Wikimedia Commons.</figcaption>
    </figure>
</div>

**From Cambrian to Reptile: The Long Ascent.** Over the following five hundred million years life left the sea: plants colonized land (about 470 Ma), tetrapods walked on it (about 375 Ma), and insects took to the air (about 400 Ma). The next 165 million years, the **Mesozoic** (252–66 Ma), belonged to the reptiles. Dinosaurs came to dominate every land habitat; it was also the era in which the single supercontinent tore itself apart into the drifting plates we know, and a single impact, at its end, reset the board. None of it was aimed at anything. In this one contingent branch of the tree it is the narrow gate through which a lineage of small warm-blooded mammals survived, then became primates, then hominins, then *Homo sapiens* — and then the builders of silicon, and of this page.

### The First Brain: From Nerve Net to Cortex

For most of life's history there was no brain. A sponge has no neurons at all; a jellyfish has a nerve net, a diffuse web of cells that can contract a bell and coordinate a tentacle but has no centre, no front, and no map of the world. The first major step toward a brain was **cephalization** -- the concentration of sensory and nervous tissue at the front end of a bilaterally symmetrical animal, the end that meets the world first. That step is written into the body plan of the first bilaterians, which the Cambrian fossil record preserves in such abundance: a front and a back, a left and a right, a mouth and an anus, and a cluster of neurons near the mouth.

The fossil record of soft nervous tissue is almost empty, but it is not completely empty. In 2012, \cite[Ma et al. (2012)]{ma2012fuxianhuia} described *Fuxianhuia protensa*, a 520-million-year-old arthropod from Chengjiang whose brain, optic lobes, and segmental nerve cord are preserved in remarkable detail. It is one of the oldest known brains, and it already has the architecture of a modern arthropod: a tripartite brain, paired optic lobes, and a ladder-like ventral nerve cord. The first brain was not a blob; it was a segmented, sensory, front-end control system.

<div class="image-row">
    <figure>
        <img src="fuxianhuia_protensa_fossil.jpg" alt="Fossil of Fuxianhuia protensa from the Chengjiang biota, showing the head shield and segmented body" />
        <figcaption class="md">The \citealternativetitle{img_fuxianhuia_fossil} (CC0): a fossil of *Fuxianhuia protensa* from the Chengjiang biota. The species is famous for specimens in which the brain and optic lobes are preserved. Source: \citeauthor{img_fuxianhuia_fossil}, \citeyear{img_fuxianhuia_fossil}, \citealternativetitle{img_fuxianhuia_fossil}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="fuxianhuiid_cns.png" alt="Reconstruction of the central nervous system of a fuxianhuiid, based mainly on Fuxianhuia protensa" />
        <figcaption class="md">The \citealternativetitle{img_fuxianhuiid_cns} (CC BY-SA 4.0): the brain, optic lobes, and ventral nerve cord of a fuxianhuiid, reconstructed mainly from *Fuxianhuia protensa*. Source: \citeauthor{img_fuxianhuiid_cns}, \citeyear{img_fuxianhuiid_cns}, \citealternativetitle{img_fuxianhuiid_cns}, Wikimedia Commons.</figcaption>
    </figure>
</div>

The deepest surprise came from genomics. The ctenophores, or comb jellies, are among the simplest animals with neurons, and their genome sequence placed them near the base of the animal tree. \cite[Moroz et al. (2014)]{moroz2014ctenophore} found that ctenophores lack many of the genes that build the neurons of other animals, and that their neurotransmitters and synapses are partly different. The result reopened a question that had seemed settled: did the nervous system evolve once, in the common ancestor of all animals, or more than once, independently, in ctenophores and in the lineage that led to us? The answer is still debated, and it matters for the history of the mind: if neurons evolved twice, then the brain is not a single invention but a solution that evolution discovered more than once.

<figure>
    <img style="width: 55%; display: block; margin: 0 auto;" src="pleurobrachia_bachei.jpg" alt="Pleurobrachia bachei, a comb jelly, swimming in dark water" />
    <figcaption class="md">The \citealternativetitle{img_pleurobrachia_bachei} (CC0): *Pleurobrachia bachei*, a ctenophore or comb jelly. Ctenophores have neurons, but many of the genes that build other animals' neurons are absent or not expressed in them. Source: \citeauthor{img_pleurobrachia_bachei}, \citeyear{img_pleurobrachia_bachei}, \citealternativetitle{img_pleurobrachia_bachei}, Wikimedia Commons.</figcaption>
</figure>

In vertebrates the brain is a tripartite organ -- hindbrain, midbrain, forebrain -- built around the same ancient senses. The hindbrain runs the automatic machinery of breathing and balance; the midbrain routes vision and hearing; the forebrain, in mammals, grows into the cortex. The human brain is not a scaled-up chimpanzee brain in every respect, but it is, in cell counts, a remarkably regular primate brain: about 86 billion neurons, most of them in the cerebral cortex and cerebellum, packed into an organ that costs about a fifth of the body's resting energy (\cite[Herculano-Houzel, 2012]{herculano2012brain}). What makes it special is not a new kind of cell but the number and connectivity of old ones -- and the culture that the organ can learn from.

### The First Eye: How Light Became a Picture

Vision is older than eyes. The protein that catches light, **opsin**, is ancient and widely shared; even single-celled organisms have light-sensitive proteins (\cite[Schlosser, 2018]{schlosser2018senses}). What evolved later was the eye: a patch of photoreceptors, a pigment screen, a lens, and a retina that turns an image into a map. The first eyes were probably simple **eyespots**, patches of light-sensitive cells that told an animal which way was up or where the light came from. From there, evolution had only to add a cup, a pinhole, and a lens.

The Cambrian fossil record shows how far the process had gone by 515 million years ago. \cite[Paterson et al. (2011)]{paterson2011anomalocaris} found that the giant predator *Anomalocaris* had **compound eyes** with more than 16,000 lenses in a single eye -- among the most acute eyes known from the Cambrian, and a sign that vision was already a weapon in the arms race of the seas. The first eyes were not passive windows; they were targeting systems.

<figure>
    <img style="width: 100%; height: auto; display: block;" src="anomalocaris_eye_fossil.jpg" alt="Fossilised compound eye of Anomalocaris preserved in pyrite, showing the lenses" />
    <figcaption class="md">The \citealternativetitle{img_anomalocaris_eye_fossil} (CC BY 2.0): an *Anomalocaris* eye preserved in pyrite. The compound eye had more than 16,000 lenses in a single eye (\cite[Paterson et al., 2011]{paterson2011anomalocaris}). Source: \citeauthor{img_anomalocaris_eye_fossil}, \citeyear{img_anomalocaris_eye_fossil}, \citealternativetitle{img_anomalocaris_eye_fossil}, Wikimedia Commons.</figcaption>
</figure>

The vertebrate eye and the cephalopod eye are the textbook case of **convergent evolution**: two lineages built a camera eye independently, with a lens, an iris, and a retina. They are not identical. The vertebrate retina is **inverted**: the photoreceptors point away from the light, and the nerve fibres run across the front of the retina and gather at the optic disc, leaving a **blind spot**. The cephalopod retina is everted, with the photoreceptors facing the light and no blind spot (\cite[Nilsson and Pelger, 1994]{nilsson1994eye}). This is not evidence of a perfect designer; it is evidence of a tinkerer who works with the materials at hand. \cite[Darwin (1859)]{darwin1859origin} already saw the difficulty and the way out: if the eye can vary in every generation, and if every small improvement helps, then a camera eye can be built by natural selection from a simple light-sensitive spot.

How long would that take? \cite[Nilsson and Pelger (1994)]{nilsson1994eye} modelled the transition from a flat patch of photoreceptors to a focused camera eye as a sequence of small, heritable changes. Under deliberately pessimistic assumptions, they estimated that a camera eye could evolve in only a few hundred thousand years -- a geological instant. The eye is not a miracle that defies evolution; it is a gradient that evolution can climb.

### The First Experience?

If the brain and the eye are hardware, experience is the thing the hardware is supposed to explain, and it is the hardest thing in this book. A brain can process the wavelength of red, discriminate it from green, and report it; but why is there a *redness* to red, a "something it is like" to see it? A nociceptor can trigger a withdrawal reflex without any experience of pain; the machinery of damage detection is not the feeling of damage. The question has a name -- the **hard problem of consciousness** -- and it was stated most sharply by \cite[Chalmers (1995)]{chalmers1995hard}, building on the question Thomas Nagel posed in \cite[What Is It Like to Be a Bat?]{nagel1974bat}. The easy problems are functional: attention, report, integration, discrimination. The hard problem is why any of that is accompanied by experience at all.

Evolution can tell us when the *machinery* appeared, but it cannot tell us when the *lights came on*. The first nervous systems were probably not conscious in any rich sense; a nerve net that coordinates a jellyfish's bell is a control system, not a self. The first centralized brains gave an animal a model of its body and its surroundings -- on the predictive-processing view, a brain is a model that minimizes the mismatch between expectation and input (\cite[Seth, 2021]{seth2021pp}) -- and a model of a model, a self-model, may be the threshold at which experience becomes possible (\cite[Metzinger, 2003]{metzinger2003being}). But the threshold is not visible in the fossil record. The brain of *Fuxianhuia* is preserved; its experience is not.

This is where the deep history of life hands over to philosophy. The rest of the question -- which animals are conscious, whether consciousness is graded or binary, whether it is functional or biological, and what it would mean for a machine to have it -- is taken up in [the chapter on philosophy](philosophy.php#consciousness). What the history of life can say is narrower and more honest: brains and eyes are old, experience is invisible, and the gap between the two is the oldest unsolved problem in the study of mind.

### The Age of Dinosaurs and the Shifting Continents

**The Dragons Before the Dinosaurs.** The bones of extinct animals were collected long before paleontology existed, and the early "analyses" were wrong in an instructive way. As early as the 6th century BC the Greek thinker Xenophanes (570–480 BC) recognized that fossil seashells were the remains of real sea creatures and used them to argue that dry land had once lain under the sea; a millennium later the ancient Chinese read the same kind of stone as **dragon bones** and recorded them as such (\cite[History of paleontology (Wikipedia contributors, 2026)]{paleontology_history_wiki}). For over a thousand years the dominant explanation was that fossils were accidents of nature, "petrifying fluids" rather than the remains of animals. The first modern, correct reading was that of \citeauthorlastnameand{steno1669solido}, who in \citeyear{steno1669solido} compared the fossil "tongue stones" (glossopetrae) to the teeth of a shark he had dissected, concluded they were genuine shark teeth, and in the process laid down the **laws of stratigraphy** (superposition, horizontality) that let a fossil be placed in time (\cite[Steno, 1669]{steno1669solido}).

**The First Dinosaurs: Three Lizards and a Name.** It took until the 1820s for a fossil to be recognized as a genuinely new, giant, land-dwelling reptile. In \citeyear{buckland1824megalosaurus} \citeauthorlastnameand{buckland1824megalosaurus} described a lower jaw from the Jurassic of Stonesfield, England, and named it *Megalosaurus*, the "great lizard," the first dinosaur to receive a scientific name. The following year \citeauthorlastnameand{mantell1825iguanodon}, a country doctor, named a second giant reptile from Cretaceous teeth that resembled an iguana's: *Iguanodon* (\cite[Mantell, 1825]{mantell1825iguanodon}). Mantell added *Hylaeosaurus* in the 1830s and, in 1831, published his synthesis, *The Age of Reptiles*, which first split the reptile-fossil strata into the intervals we now call the Triassic, Jurassic, and Cretaceous (\cite[History of paleontology (Wikipedia contributors, 2026)]{paleontology_history_wiki}). In \citeyear{owen1842dinosauria} the comparative anatomist \citeauthorlastnameand{owen1842dinosauria} did something none of them had done: he noticed that *Megalosaurus*, *Iguanodon*, and *Hylaeosaurus* shared a suite of hip and jaw features that no living reptile had, and carved them out into a new order, the **Dinosauria**, the "terrible lizards" (\cite[Owen, 1842]{owen1842dinosauria}). The word *paleontology* itself was coined only a few years earlier, in 1822. In 1861 a Bavarian quarry yielded *Archaeopteryx*, the feathered, toothed animal that is the first bird and the living hinge between reptile and bird; and in 1858 Joseph Leidy described *Hadrosaurus*, the first North American dinosaur known from good remains (\cite[History of paleontology (Wikipedia contributors, 2026)]{paleontology_history_wiki}).

<div class="image-row">
    <figure>
        <img src="tyrannosaurus_rex_mount.jpg" alt="Mounted skeleton of Tyrannosaurus rex, the iconic apex predator of the Late Cretaceous" />
        <figcaption class="md">The \citealternativetitle{img_tyrannosaurus_rex_mount} (CC BY-SA 3.0): a mounted skeleton of <em>Tyrannosaurus rex</em>, the iconic apex predator of the Late Cretaceous, the age the dinosaurs dominated for 165 million years. Source: \citeauthor{img_tyrannosaurus_rex_mount}, \citeyear{img_tyrannosaurus_rex_mount}, \citealternativetitle{img_tyrannosaurus_rex_mount}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="archaeopteryx_durbed.jpg" alt="Archaeopteryx lithographica, the feathered first bird, the transitional form between dinosaurs and birds" />
        <figcaption class="md">The \citealternativetitle{img_archaeopteryx_durbed} (CC BY-SA 3.0): <em>Archaeopteryx lithographica</em>, the feathered, toothed "first bird" found in Bavaria in 1861, the living hinge between the reptile world of the dinosaurs and the birds we still see. Source: \citeauthor{img_archaeopteryx_durbed}, \citeyear{img_archaeopteryx_durbed}, \citealternativetitle{img_archaeopteryx_durbed}, Wikimedia Commons.</figcaption>
    </figure>
</div>

**The Shifting Continents: Pangaea and Plate Tectonics.** The dinosaurs did not live on a static Earth; they lived on a supercontinent falling apart, and the realization that continents *move* is one of geology's great displaced prerequisites. The suspicion goes back to the cartographer Abraham Ortelius in 1596, who saw that the coasts of the Americas looked "torn away" from Europe and Africa; the Austrian geologist Eduard Suess named the southern landmasses **Gondwana** in 1885 (\cite[Continental drift (Wikipedia contributors, 2026)]{continental_drift_wiki}). But it was the meteorologist \citeauthorlastnameand{wegener1915origin} who, in \citeyear{wegener1915origin}, assembled the evidence into a theory: the continents had once formed a single **Pangaea** and drifted apart, as shown by the fit of the coasts, by matching fossils on both sides of the Atlantic (the freshwater reptile *Mesosaurus* in Brazil and South Africa, the seed-fern *Glossopteris* on every southern continent), and by glacial marks that make sense only if the continents were joined (\cite[Wegener, 1915]{wegener1915origin}). It was rejected for a generation because no one knew the *engine*. \citeauthorlastnameand{holmes1931convection} proposed it in \citeyear{holmes1931convection}: **mantle convection**, slow churning driven by radioactive heat (\cite[Holmes, 1931]{holmes1931convection}). The decisive confirmation came only in the early 1960s: \citeauthorlastnameand{hess1962seafloor} showed the sea floor is young, born at mid-ocean ridges and recycled at subduction zones — **seafloor spreading** (\cite[Hess, 1962]{hess1962seafloor}) — and in \citeyear{vinematthews1963magnetic} \citeauthorlastnameand{vinematthews1963magnetic} showed the ocean floor carries mirror-symmetric bands of reversed magnetism, the "conveyor belt" explicable only if new crust is continually born at the ridge and carries the field's reversals with it (\cite[Vine and Matthews, 1963]{vinematthews1963magnetic}). **Plate tectonics** was a fact by 1967, and it is the one process that shaped both the Mesozoic world of the dinosaurs and the world the mammals inherited.

<figure>
    <img style="width: 100%; height: auto; display: block;" src="pangaea_200ma.jpg" alt="Map of Pangaea, the supercontinent, at 200 million years ago, before the continents broke apart" />
    <figcaption class="md">The \citealternativetitle{img_pangaea_200ma} (CC BY-SA 4.0): Pangaea, the supercontinent, at about 200 million years ago, just before it began to break apart into the continents that would drift to their present positions. Source: \citeauthor{img_pangaea_200ma}, \citeyear{img_pangaea_200ma}, \citealternativetitle{img_pangaea_200ma}, Wikimedia Commons.</figcaption>
</figure>

### The Meteor That Ended the Age of Dinosaurs

For 165 million years the dinosaurs were the dominant land animals, and nothing in their long reign pointed toward anything resembling us. The record ends abruptly at the **Cretaceous–Paleogene (K–Pg) boundary**, about 66 million years ago: the non-avian dinosaurs, the pterosaurs, the ammonites, and roughly three-quarters of all plant and animal species vanished in a geologic instant (\cite[Chicxulub crater (Wikipedia contributors, 2026)]{chicxulub_wiki}).

The cause is the cleanest "smoking gun" in geology. In \citeyear{alvarez1980extinction} a team led by the Nobel laureate Luis Alvarez, together with his son the geologist Walter Alvarez, measured the element **iridium** in the thin clay that marks the K–Pg boundary at Gubbio, Italy, and found it running about a hundred and sixty times above background — far too much for any Earth process, since iridium is rare in the crust but common in asteroids (\cite[Alvarez et al., 1980]{alvarez1980extinction}). Almost simultaneously, Jan Smit and Jan Hertogen reported the same boundary spike from Spain, and the hypothesis that an impact, not slow evolution, had done the killing took hold despite a decade of bitter controversy (\cite[Smit and Hertogen, 1980]{smit1980boundary}). The site of the blow was found in \citeyear{chicxulub1991crater}: buried under the Yucatán Peninsula in Mexico, a ring roughly two hundred kilometres across, the **Chicxulub** crater, the scar of a ten-kilometre asteroid striking at about twenty kilometres per second (\cite[Hildebrand et al., 1991]{chicxulub1991crater}). The impact vaporized sulfur-rich rock, choked the sky with dust and sulfate for years, halted photosynthesis, and collapsed the food chain; the climate disruption, not the blast, is what finished the dinosaurs (\cite[Chicxulub crater (Wikipedia contributors, 2026)]{chicxulub_wiki}).

<div class="image-row">
    <figure>
        <img src="chicxulub_impact_artist.jpg" alt="Artist's impression of a ten-kilometre asteroid striking the shallow seas of the Yucatan Peninsula, forming the Chicxulub crater" />
        <figcaption class="md">The \citealternativetitle{img_chicxulub_impact_artist} (Public domain): an artist's impression of the Chicxulub impact — a ten-kilometre asteroid striking the shallow seas of what is now the Yucatán Peninsula 66 million years ago, the event that ended the age of dinosaurs. Source: \citeauthor{img_chicxulub_impact_artist}, \citeyear{img_chicxulub_impact_artist}, \citealternativetitle{img_chicxulub_impact_artist}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="kpge_iridium_anomaly.png" alt="Chart showing the spike of iridium at the Cretaceous-Paleogene boundary, the iridium anomaly that pointed to an extraterrestrial impact" />
        <figcaption class="md">The \citealternativetitle{img_kpge_iridium_anomaly} (CC BY-SA 4.0): the iridium anomaly — the spike of the meteoritic element iridium found exactly in the clay layer that marks the Cretaceous–Paleogene boundary, the "smoking gun" that pointed to an extraterrestrial impact rather than slow, gradual extinction. Source: \citeauthor{img_kpge_iridium_anomaly}, \citeyear{img_kpge_iridium_anomaly}, \citealternativetitle{img_kpge_iridium_anomaly}, Wikimedia Commons.</figcaption>
    </figure>
</div>

### Why a Dinosaur's Death Belongs in the History of Machines

It may seem that the death of Dinosaurs does not belong in the history of AI systems, but this is wrong. Without the impact of the meteor that killed off the dinosaurs, we wouldn't be here today; the impact had **no purpose** and no aim: it did not select for mammals, it did not anticipate primates, and it certainly had no language model in mind. It was a bullet that happened, in this one branch of a contingent tree, to remove the dominant competitor. The small, mostly nocturnal, warm-blooded mammals that had lived in the shadow of the dinosaurs for well over a hundred million years were spared largely because they were too small and too hidden to be wiped out; the radiation of mammals into the emptied niches is the one that led, over the following tens of millions of years, to the primates, then the hominins, then a brain large enough to smelt silicon and write a transformer.

But that is only *one* outcome among an almost unlimited number, and it is the one we are in, not the one anything was driving at. The same blast that cleared the way for our ancestors also annihilated the ammonites, the pterosaurs, and most of the other lineages of the age; the K–Pg survivors also became whales, bats, elephants, and mice, none of which build anything. We are not the *point* of the impact; we are a **survivor of an accident**, the same way the iron in your blood is a survivor of a supernova. Every node in the chain, from the first cell to this sentence, is a *necessary condition* for the next in the branch that was actually realized — no oxygen, no eukaryotes; no eukaryotes, no multicellularity; no asteroid, no open niches for mammals; no mammals, no primates; no primates, no brain; no brain, no silicon; no silicon, no LLM — yet no one in that chain, not the asteroid and not the first neuron, was working toward the endpoint. The endpoint is an **outcome among many**, none foreseen, and the fact that it happened *to* us belongs in the same humble register as every other displaced prerequisite on this page.

### The Development of Humans

Humans are not descended from monkeys or any other primate living today; rather, humans and modern apes share common ancestors at various points in the deep past. The order Primates diverged from other mammals approximately 65–80 million years ago, and the lineage leading to Old World monkeys (Cercopithecoidea) split from the lineage leading to apes (Hominoidea) roughly 25–30 million years ago (\cite[Begun, 2003]{begun2003planet}). Within the apes, the human lineage (Hominini) diverged from the lineage leading to chimpanzees and bonobos between approximately 6 and 8 million years ago.

Early hominins such as *Sahelanthropus tchadensis* (approximately 7 million years ago) and *Ardipithecus ramidus* (approximately 4.4 million years ago) show a mosaic of ape-like and human-like features (\cite[White et al., 2009]{white2009ardipithecus}). The genus *Australopithecus* (approximately 4–2 million years ago) exhibited habitual bipedalism while retaining relatively small brains. Stone-tool knapping, however, **predates** the genus *Homo*: the \citealternativetitle{lomekwi} from approximately 3.3 million years ago, attributed to late australopithecines, is the oldest known assemblage. The emergence of the genus *Homo* around 2.8 million years ago was associated with increasing brain size and the more systematic **\citealternativetitle{oldowan}** tool industry, the first technology unambiguously tied to *Homo habilis*. *Homo erectus* (approximately 1.9 million years ago) was the first hominin to spread beyond Africa and developed the more sophisticated Acheulean hand-axe technology. The earliest *secure* archaeological evidence for the controlled use of fire comes from Wonderwerk Cave in South Africa, dated to approximately one million years ago (\cite[Berna et al., 2012]{wonderwerk}); the species responsible (late *H. erectus* or a contemporaneous early *Homo* form) is debated.

### The Upright Ape: Bipedalism, the Pelvis, and the Brain

**The sequence matters.** Habitual bipedalism is far older than the large brain: it is well established in *Australopithecus* by about 4–3 million years ago, while brain size remained close to that of a chimpanzee (\cite[Gruss and Schmitt, 2015]{gruss2015pelvis}). The first thing upright walking changed was therefore not the size of the brain but the architecture of the pelvis.

**The pelvis was re-engineered, not simply enlarged.** In apes the iliac blades are tall and lie more along the sides of the body; in hominins they shortened and broadened into a bowl that stabilizes the trunk over each stance leg and anchors the gluteal muscles. In australopithecines the pelvis was broad overall, with a flattened, platypelloid birth canal; only with *Homo sapiens* did the narrow, more circular modern birth canal appear, one whose shape and alignment force the fetal head to rotate as it descends. The popular shorthand — bipedalism enlarged the pelvis, which allowed bigger-brained babies — is therefore only half true. Upright walking *reshaped* the pelvis, and the modern human pelvis is narrower, not wider, than that of earlier bipedal hominins; what grew was the brain, while the birth canal changed shape and human infants were born at an earlier, more helpless stage (\cite[Gruss and Schmitt, 2015]{gruss2015pelvis}).

**How the human pelvis became possible.** A 2025 study of the developmental genetics of the human pelvis identified two shifts unique to our lineage: the ilium's cartilage growth plate rotated into an orientation perpendicular to that of other primates, and ossification was delayed and reordered. Together these changes let the human ilium grow into its distinctive bowl shape, the skeletal innovation that made efficient bipedalism possible (\cite[Senevirathne et al., 2025]{senevirathne2025bipedalism}).

**A three-way compromise.** The pelvis is not a solved engineering problem but a trade-off among locomotion, childbirth, and thermoregulation. A 2025 genomic study of 31,115 dual-energy X-ray scans found that birth-canal dimensions are highly heritable, that their genetic architecture differs between the sexes in ways that track reproductive function, and that birth-canal width is genetically correlated with head width — evidence that the human pelvis and the enlarging brain coevolved, partially mitigating the mismatch (\cite[Xu et al., 2025]{xu2025pelvis}). The same study found that the trade-off is real: wider birth canals were associated with slower walking and higher hip-osteoarthritis risk, while narrower ones were associated with lower pelvic-floor-disorder risk but more obstructed labor.

**The obstetrical dilemma — and its critics.** The classical explanation, developed by Rosenberg and Trevathan, is the *obstetrical dilemma*: the same remodelling that made bipedalism efficient narrowed the bony birth canal, while encephalization enlarged the fetal head, so human birth became unusually difficult and was "solved" by delivering the infant at an earlier, more helpless stage (\cite[Rosenberg and Trevathan, 1995]{rosenberg1995obstetrical}). The strong version of that story is now contested. \cite[Dunsworth et al. (2012)]{dunsworth2012altriciality} argue that limits to maternal metabolism, not the pelvis, are the primary constraint on gestation length and fetal growth: the pelvis makes birth harder, but there is little evidence that it shortened pregnancy. And a dynamic biomechanical study by \cite[Warrener et al. (2015)]{warrener2015pelvis} found that a wider pelvis does not raise the metabolic cost of walking or running, removing one of the assumed locomotor costs of a roomier birth canal. The modern picture is thus not "a bigger pelvis allowed a bigger brain at birth." It is a constrained compromise whose costs are real but whose severity is still debated.

**Large infants, but not large babies' brains.** Humans do give birth to proportionately large infants — about 6% of maternal body mass, versus about 3% in chimpanzees — and this shift may reach back to *Australopithecus* (\cite[DeSilva, 2011]{desilva2011infants}). But the human neonate's brain is still far from adult size. Much of the brain's growth, and the characteristic globular shape of the modern human braincase, develops after birth during an extended, highly dependent childhood (\cite[Hublin et al., 2015]{hublin2015brain}; \cite[Neubauer et al., 2018]{neubauer2018brainshape}). That is the real answer to the obstetric squeeze: humans do not grow a full-size brain in the womb. They grow it outside, while the mother's metabolism, the family, and the group carry the cost.

**The expensive brain, and what it bought.** A large brain is metabolically expensive: the adult human brain is about 2% of body mass but consumes about 20% of the total body energy budget, and it is, in cellular terms, a scaled-up primate brain with roughly 86 billion neurons — which is why a bigger brain buys more computation, but only indirectly (\cite[Herculano-Houzel, 2012]{herculano2012brain}). Brain size is therefore a rough proxy, not an IQ meter: neuron number, connectivity, and the developmental and cultural scaffolding of childhood matter as much as volume. What the fossil record supports is a feedback loop, not a single cause. Upright walking reshaped the pelvis and may have left the hands freer for carrying and toolmaking; a changing climate and diet favored larger brains; larger brains made birth harder and childhood longer; longer childhood made cultural learning and cooperative care more important; and those, in turn, amplified the returns to a bigger brain. Each step was a constraint on the next, not a plan.
</div>

<div class="md" data-depth="80">
The controlled use of fire was a major \cite[turning point]{wonderwerk}
in human evolution. While extensive deposits of ash and charcoal
from sites dating to the past 400,000 years are well documented, the
evidence for fire from earlier contexts has long been subject to
alternative interpretations.

At \cite[Wonderwerk Cave]{wonderwerk}
in South Africa, micromorphological analysis and Fourier
transform infrared microspectroscopy of intact sediments from the
Early Acheulean Stratum 10, dated to approximately one Million Years Ago, provide
the earliest secure evidence for burning in an archaeological context.

The angularity of bone fragments and the
exceptional preservation of ashed plant material indicate that these
components were combusted and accumulated locally, approximately 30
meters inside the cave, ruling out transport by wind or water as well
as spontaneous guano combustion.

Fire awareness among hominins, however, almost certainly predates such
hearth evidence: as savanna-dwelling primates exposed to frequent
lightning-caused bush fires, early hominins would have engaged with
fire first as foragers, retrieving eggs, small animals, and
invertebrates made visible by burning landscapes, as described by
\citeauthorlastnameand{controlleduseoffire}.

Over time, these simple interactions
were stretched in space and time, pushing toward a division of labor
in which slow-burning materials had to be selected and guarded while
other subsistence activities continued.

The simplest ignition technique, rubbing a stick in a groove in a wooden “hearth”, requires no more
conceptual complexity than hafting, since both involve bringing two
components together via a vital intermediary: tinder in the one,
\cite[fixative in the other]{controlleduseoffire}.

\cite[By 120,000 years ago]{controlleduseoffire}, pierced shell beads indicate knowledge of twine or cord,
which would have been necessary for operating a fire drill.
Fire extended the waking day, enabled
cooking, which, according to \citeauthor{wrangham2009catching}'s cooking hypothesis,
dramatically improved nutrient absorption and supported the increase
in brain size through the Pleistocene, provided protection from predators, and
facilitated social gathering. In this
sense, the controlled use of fire and its associated tools sit at the
very beginning of the history of machines as a history of
**abstraction**, where human effort is progressively “drawn away”
from the direct task.
</div>

<div class="md" data-depth="80">
Archaic humans including Neanderthals and Denisovans diverged from the lineage leading to modern humans roughly 500,000–700,000 years ago. Anatomically modern *Homo sapiens* appeared in Africa approximately 300,000 years ago (\cite[Hublin et al., 2017]{hublin2017jebel}). The date at which the cognitive prerequisites for full language were in place remains contested: some scholars speculate, on largely indirect grounds, that they were present by about 135,000 years ago (\cite[Miyagawa et al., 2025]{earlylanguage}), but no direct archaeological evidence for symbolic language of that age survives; the earliest undisputed evidence for fully symbolic behaviour dates to roughly 100,000 years ago. The emergence of modern human behavior (\cite[Henshilwood et al., 2002]{emergenceofmodernhumanbehaviour}), including symbolic art and complex tool manufacture, is attested from at least 100,000 years ago. The development of agriculture approximately 10,000–12,000 years ago and the subsequent rise of civilizations in Mesopotamia, Egypt, the Indus Valley, and China set the stage for the accumulation of knowledge across generations that would eventually produce philosophy, mathematics, and science, and, ultimately, the intellectual infrastructure for artificial intelligence.
</div>

<div class="md" data-depth="80">
### Clothing and Shelter: The First Portable Environments

Clothing and shelter are two technologies older than agriculture, writing, or the usage of metal, and both widened the range of climates, materials, and problems a human group could occupy. A naked human can survive a cold night only with fire and a windbreak; a clothed human can carry part of that fire's work on their back.

The earliest evidence for clothing is indirect, because hide, sinew, and plant fibre decay. The strongest genetic clue comes from the body louse, *Pediculus humanus corporis*, which lives in clothing and cannot survive long away from it. A 2011 Bayesian analysis of louse genes placed the divergence of clothing lice from head lice at least 83,000 and possibly as early as 170,000 years ago, which implies that humans were wearing clothes within that window (\cite[Toups et al., 2011]{toups2011origin}). Archaeology catches the same technology from another side. Hide-scraping stone tools appear in the Early and Middle Pleistocene; bone awls for piercing hides are found at Blombos Cave about 73,000 to 70,000 years ago; and the first eyed needles appear in Siberia at least 40,000 years ago (\cite[Gilligan et al., 2024]{gilligan2024needles}). The needle is a small object with a large consequence: fitted, layered clothing traps air and blocks wind far better than a draped skin, and the fine sewing that made underwear possible also made it possible to attach beads and ornaments to the surface of clothes. Clothing became dress, a social signal as well as a thermal one.

Woven clothing survives even less often than hide, but a few pieces do. The oldest known woven garment is the **Tarkhan dress**, a linen dress from a tomb at Tarkhan in Egypt, radiocarbon-dated to between 3482 and 3102 BCE and now in the Petrie Museum in London (\cite[Tarkhan dress, 2026]{tarkhan_dress_wiki}). It is the oldest surviving woven garment, and it is one survivor among the countless garments that have vanished.

The oldest known leather shoe is the **Areni-1 shoe**, found in 2008 in a cave in Armenia and dated to about 5,500 years ago. It is cut from a single piece of hide, and it survives because the cave's cool, dry conditions preserved it (\cite[Areni-1 shoe, 2026]{areni1_shoe_wiki}).

<div class="image-row">
    <figure>
        <img src="image.php?f=tarkhan_dress.jpg&w=520" alt="The Tarkhan dress, a pleated linen garment from ancient Egypt, the oldest surviving woven piece of clothing" />
        <figcaption class="md">The \citealternativetitle{img_tarkhan_dress} (CC BY-SA 2.0): the Tarkhan dress, a linen garment from Tarkhan, Egypt, dated to between 3482 and 3102 BCE and held by the Petrie Museum in London. It is the oldest surviving piece of woven clothing. Source: \citeauthor{img_tarkhan_dress}, \citeyear{img_tarkhan_dress}, \citealternativetitle{img_tarkhan_dress}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="image.php?f=areni_shoe.jpg&w=700" alt="The Areni-1 shoe, a one-piece leather shoe from Armenia, the oldest known leather footwear" />
        <figcaption class="md">The \citealternativetitle{img_areni_shoe} (CC0): the Areni-1 shoe from a cave in Armenia, about 5,500 years old and cut from a single piece of hide. It is the oldest known leather shoe. Source: \citeauthor{img_areni_shoe}, \citeyear{img_areni_shoe}, \citealternativetitle{img_areni_shoe}, Wikimedia Commons.</figcaption>
    </figure>
</div>

Shelter has an older and more ambiguous record. A cave is not a building, but it becomes one when fire, stone rings, and repeated occupation turn it into a fixed place. The earliest known deliberately shaped wooden structure is at Kalambo Falls in Zambia, dated to at least 476,000 years ago: two interlocking logs with cut marks, most likely a platform or walkway rather than a house (\cite[Barham et al., 2023]{barham2023kalambo}). At Terra Amata near Nice, about 400,000 years ago, excavators found what they interpreted as hut floors with hearths and stone windbreaks; the interpretation is disputed, and some archaeologists read the same patterns as natural disturbance, so the site is best treated as possible rather than certain evidence of a built shelter (\cite[Terra Amata, 2026]{terra_amata_wiki}).

The first unmistakable dwellings come much later, with the Upper Paleolithic. At Mezhyrich in Ukraine, about 15,000 years ago, people built huts from mammoth bones, a clear case of a planned shelter in a treeless landscape (\cite[Mezhyrich, 2026]{mezhyrich_wiki}). Permanent buildings belong to the Neolithic: the stone tower at Jericho (about 8000 BCE) and the repeated houses of Çatalhöyük (7500 to 5600 BCE) are fixed, maintained, and inherited structures. The next section follows that shift from portable camps to fixed villages, the change that made granaries, scribes, and eventually libraries possible.

<div class="image-row">
    <figure>
        <img src="paleolithic_needle.jpg" alt="An eyed bone needle from the Upper Paleolithic, Dordogne, France" />
        <figcaption class="md">The \citealternativetitle{img_paleolithic_needle} (CC0): an eyed needle of bone from the Upper Paleolithic, Dordogne, held by the Musée Saint-Remi in Reims. The eye turns a pointed awl into a tool that carries thread through hide, the small step that made fitted clothing practical. Source: \citeauthor{img_paleolithic_needle}, \citeyear{img_paleolithic_needle}, \citealternativetitle{img_paleolithic_needle}, Wikimedia Commons.</figcaption>
    </figure>
    <figure>
        <img src="image.php?f=mezhirich_mammoth_hut.jpg&w=900" alt="Reconstruction of a dwelling built from mammoth bones at Mezhyrich, Ukraine" />
        <figcaption class="md">The \citealternativetitle{img_mezhirich_mammoth_hut} (CC BY-SA 3.0): a reconstruction of a mammoth-bone dwelling of the kind found at Mezhyrich, Ukraine, and dated to about 15,000 years ago. The bones are the frame and the insulation at once, a building made from the animals the builders hunted. Source: \citeauthor{img_mezhirich_mammoth_hut}, \citeyear{img_mezhirich_mammoth_hut}, \citealternativetitle{img_mezhirich_mammoth_hut}, Wikimedia Commons.</figcaption>
    </figure>
</div>
</div>

<div class="md" data-depth="80">
### The First Images of People

#### The Earliest Figures: 40,000–35,000 Years Ago

The oldest undisputed images of a person are small figurines of the Aurignacian: the **Venus of Hohle Fels**, a six-centimetre carving of mammoth ivory from a cave near Schelklingen, is the oldest known depiction of a human being (\cite[Conard, 2009]{conard2009hohlefels}); the **Venus of Galgenberg** ("Fanny"), a serpentine statuette from the Stratzing excavation in Austria, is among the oldest of its kind (\cite[Neugebauer-Maresch, 1989]{neugebauer1989galgenberg}). Abstract symbolic expression is older, but these are the earliest clear *figures* of a person.

What they already contain is a move that would run for forty thousand more years: an idea in the head, **pulled out and made into a thing in the world**. The figurine is a model of a person held in the hand, external to the brain that made it, exactly as a network's weights are a physical, external model of a concept. And it takes two things to make one, a *creative* act that conjures a representation which did not exist, and the practical act of **working with the world** to pin the idea into matter, the ancestors of generation and of tool-use in machine learning.

\marginfig{venus_hohle_fels.jpg}{The Venus of Hohle Fels, a mammoth-ivory figurine about 6 cm tall, from the Hohle Fels cave near Schelklingen, Germany (40,000 to 35,000 years old). [Photo: Ramessos, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:VenusHohlefels2.jpg)}

\marginfig{venus_galgenberg.jpg}{The Venus of Galgenberg, nicknamed "Fanny", in green serpentine (7.2 cm), from the Stratzing site in Lower Austria (about 32,000 to 36,000 years old). [Photo: Aiwok, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Venus_vom_Galgenberg.JPG)}

#### From a Body to a Face: 26,000–14,000 Years Ago

The Venus figurines are schematic; the first *recognisable* faces came later. The carved-ivory **head from Dolní Věstonice** (Czech Republic, about 26,000 years old) is among the earliest realistic human faces, and it appears to model a specific elderly woman whose buried skull shows the same one-sided distortion as the carving \cite{dolnivestonice}. A little later, the engraved slabs of **La Marche** (France, Magdalenian, about 14,000–15,000 years ago) carry over a hundred human figures, each with a distinct face, robes and even boots \cite{lamarchecave}, so individualised that they were long disputed.

\marginfig{dolni_vestonice_head.jpg}{The ivory head from Dolní Věstonice, Czech Republic (about 26,000 years old), one of the oldest known realistic human faces; the carving matches the skull of a buried elderly woman found at the site. [Photo: Zde, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Female_face,_ivory_carving,_Doln%C3%AD_V%C4%9Bstonice,_Gravettian,_28_000_-_22_000_BP.jpg)}
</div>

<div class="md" data-depth="60">
## From Mythos to Logos: The Mental Landscape That Made Computation Thinkable

The physical prerequisites are the silicon, the cables, the cooling. Beneath them lies a *mental* layer: the habits of thought that made a reasoning machine conceivable. They were not invented for computation. They were invented to explain the sky, to justify the rule of kings, to calculate the tides, and to win at dice. The same logic that classified Greek gods now classifies the layers of a neural network; the same probability that priced a 17th-century gamble now trains a language model.

### The Mythos: How Story Shaped the Mind

Before science, there was story. Every pre-scientific civilisation explained the natural world through **mythos**: narratives in which gods, spirits, and cosmic beings directly caused natural phenomena. The sun was a chariot driven across the sky; the seasons were the result of a god's moods; earthquakes were the anger of a deity beneath the earth. This was not "wrong" in the modern sense; it was a *different kind of model*, one in which agency was located in personal beings rather than in impersonal laws.

Yet mythos was not merely an obstacle to science. It created specific mental prerequisites without which the scientific revolution would have been unthinkable:

* **The intelligibility of nature.** The Greek mythological tradition, inherited from the Hittites and Mesopotamians, contained a radical idea: the cosmos was not the arbitrary whim of a capricious god but the expression of a rational order, *kosmos* (κόσμος), as opposed to *chaos* (χάος). The opening of Hesiod's *Theogony* (c. 700 BCE) tells of the emergence of order from formless void. This is the mythological seed of the scientific conviction that nature is *legible*, that there are regularities to be discovered.

* **The homunculus model and the Great Chain of Being.** The medieval synthesis of Aristotelian biology and Christian theology produced the **Great Chain of Being** (*scala naturae*): a fixed, ranked hierarchy of all creation, from inert minerals at the bottom, through plants, animals, humans, angels, to God at the top. \citeauthorlastnameand{thomas1274summa} integrated this hierarchy into Christian doctrine in his \citetitle{thomas1274summa} (c. 1265–1274). The chain was *static*: each species held an immutable rank. This model dominated Western thought for over a millennium. Its legacy for computation is paradoxical: the chain's legacy is the idea of **discrete, nested, ranked categories**, the intuition of a *level of abstraction* and a *class*. When \citeauthorlastnameand{linnaeus1758systema} published the 10th edition of \citetitle{linnaeus1758systema} in \citeyear{linnaeus1758systema}, he was still working within the chain's logic: nature as a fixed, ranked taxonomy. It was not until \citeauthorlastnameand{darwin1859origin}'s \citetitle{darwin1859origin} (\citeyear{darwin1859origin}) that the ladder was replaced by a **branching tree**. The tree structure that survives in phylogeny is exactly the shape of hierarchical information organization: file systems, type hierarchies, ontologies.

<figure>
    <img style="width: 60%; height: auto; display: block; margin: 1em auto;" src="great_chain_of_being_1579.jpg" alt="The Great Chain of Being, a 1579 woodcut from Diego de Valadés' Rhetorica Christiana, showing the hierarchy of creation from inanimate matter up through angels to God" />
    <figcaption class="md">The \citealternativetitle{img_great_chain_of_being_1579} (Public Domain): the hierarchy of creation as \citeauthor{img_great_chain_of_being_1579} drew it in <em>Rhetorica Christiana</em> — from inert matter at the base, through plants, animals, and humans, up through the angels to God at the apex. The fixed, ranked ladder that dominated Western thought for a millennium, the last great echo of which is Linnaeus's <em>Systema Naturae</em>. Source: \citeauthor{img_great_chain_of_being_1579}, \citeyear{img_great_chain_of_being_1579}, \citealternativetitle{img_great_chain_of_being_1579}, Wikimedia Commons.</figcaption>
</figure>

* **The clockwork universe.** The mechanistic philosophy that would eventually make "the brain as a computer" thinkable began not in a laboratory but in a workshop. The development of precision clocks in the 17th century, driven by the longitude problem, created the *mental model* of the universe as a **deterministic, rule-governed mechanism**: given its current state and its rules, its future is fully determined. This is the conceptual template of the computer itself. A Turing machine is a clockwork: given a state and a transition rule, the next state is fixed.

### The Birth of Natural Philosophy: From Thales to Archimedes

The transition from mythos to **logos** (λόγος), from story to reasoned argument, began in the Greek city-states of Ionia in the 6th century BCE. The Milesian natural philosophers, **Thales of Miletus** (c. 624–546 BCE), **Anaximander** (c. 610–546 BCE), and **Anaximenes** (c. 586–526 BCE), made a move that had no precedent in any prior tradition: they proposed that natural phenomena could be explained without reference to the will of gods. Thales argued that water was the fundamental substance (*arche*) of all things; Anaximander proposed the boundless (*apeiron*); Anaximenes proposed air. These explanations were, by modern standards, wrong. But the *form* of the explanation, a natural cause operating according to a natural principle, was a revolution.

**Democritus of Abdera** (c. 460–370 BCE) went further still: he proposed that all matter is composed of indivisible particles, **atoms** (ἄτομα, "uncuttable"), moving in the void. The theory was atomism, and it was not merely a philosophical curiosity: it was a *computational* model of the physical world. Atoms are discrete units; the void is the substrate in which they move; the rules of their interaction are mechanical, not divine. The parallel to the modern digital computer is exact: discrete units (bits) on a substrate (silicon), manipulated by deterministic rules (logic gates).

**Aristotle of Stagira** (384–322 BCE) systematized natural knowledge on an unprecedented scale. His \citetitle{aristotle1685history} (c. 350 BCE) described and ranked approximately 500 animal species, ordering them by "perfection": degree of sensory equipment, presence or absence of blood, complexity. His \citetitle{aristotle1685meteorologica} (Meteorologica) established the sublunary/celestial cosmology: the lower world of the four elements (earth, water, air, fire) is changeable and corruptible; the upper world of the aether is eternal and unchanging. This cosmology blocked the scientific revolution for two millennia, because it *forbade* the idea that the same laws govern the heavens and the Earth. But Aristotle also created the other tool: **syllogistic logic**, the first formal system of deductive reasoning. A syllogism, "All men are mortal; Socrates is a man; therefore Socrates is mortal," is a *computation*: a fixed rule applied to premises to produce a necessary conclusion. Without the syllogism, there is no formal logic; without formal logic, there is no Boolean algebra; without Boolean algebra, there is no digital circuit.

**Archimedes of Syracuse** (c. 287–212 BCE) made the first systematic application of mathematics to physical problems. His \citetitle{archimedes250method} (c. 250 BCE, reconstructed from the 10th-century Archimedes Palimpsest) used a form of **integral calculus** to compute the area under a curve and the centre of mass of a parabolic segment. The method was "mechanical": he balanced geometric figures as if they had weight, using the lever as a computational device. This is the first known instance of using a *physical model* (the lever) to solve a *mathematical problem* (quadrature), an inversion that would be repeated in every analog computer from the Antikythera mechanism to the differential analyser.

### The Islamic Golden Age: The Bridge

Between the fall of the Western Roman Empire and the European Renaissance, the centre of gravity of scientific thought shifted to the Islamic world. The scholars of the **Abbasid Caliphate** (750–1258 CE) did not merely preserve Greek texts; they extended them, corrected them, and applied them in ways the Greeks had not imagined.

**Muhammad ibn Musa al-Khwarizmi** (c. 780–850 CE) wrote the \citetitle{alkhwarizmi820algebra} (c. 820 CE), the first systematic treatise on algebra, a work that gave the discipline its name (al-jabr, "the reunion of broken parts") and the discipline of *algorithm* its name (a Latinization of al-Khwarizmi's name). The book solved linear and quadratic equations by geometric and arithmetic methods, and its procedures, step-by-step, unambiguous, mechanical, are the direct ancestors of the *algorithms* that now run on every GPU.

**Ibn al-Haytham (Alhazen)** (965–1040 CE) wrote the \citetitle{ibnalhaytham1021optics} (\citeyear{ibnalhaytham1021optics}), a seven-volume work that established the **experimental method** as the foundation of optics and, by extension, of natural philosophy. Against the Greek emission and intromission theories of vision, Ibn al-Haytham argued, on the basis of controlled experiments, that vision occurs when light from an object enters the eye, and he designed the first controlled experiments in the history of science: varying one parameter at a time, recording the result, and drawing a general conclusion. The \citetitle{ibnalhaytham1021optics} also described the **camera obscura**, the direct optical ancestor of the photographic camera, the microscope, and the camera that will one day image a brain. The experimental method he codified, hypothesis, controlled experiment, quantitative measurement, general law, is the method that the Royal Society would formalize three centuries later and that the entire empirical science underlying AI depends on.
</div>

<div class="md" data-mathlevel="35" data-depth="40">
### The Scientific Revolution: 1543–1687

The Scientific Revolution was not a single event but a cascade of mutually reinforcing breakthroughs, each one displacing the last:

**Copernicus: The First Displacement.** \citeauthorlastnameand{copernicus1543revolutionibus}'s \citetitle{copernicus1543revolutionibus}, published in Nuremberg by Johannes Petreius in \citeyear{copernicus1543revolutionibus} (the year of his death), moved the Earth from the centre of the cosmos to a planet orbiting the Sun. The intellectual shock was not primarily astronomical but *metaphysical*: if the Earth is not the centre, then the human being is not the centre, and the Great Chain of Being, which had placed humanity at the navel of creation, is broken. The book was placed on the Index of Prohibited Books in 1616 and remained there until 1758. But the idea, once released, could not be contained.

<figure>
    <img style="width: 40%; height: auto; display: block; margin: 1em auto;" src="copernicus_portrait.jpg" alt="Portrait of Nicolaus Copernicus, the astronomer whose De revolutionibus (1543) moved the Earth from the centre of the cosmos to a planet" />
    <figcaption class="md">The \citealternativetitle{img_copernicus_portrait} (CC BY 4.0): Nicolaus Copernicus (1473–1543), whose <em>De revolutionibus orbium coelestium</em> (\citeyear{copernicus1543revolutionibus}) displaced the Earth from the centre of the cosmos — the first and most consequential displacement in the Scientific Revolution. Source: \citeauthor{img_copernicus_portrait}, \citeyear{img_copernicus_portrait}, \citealternativetitle{img_copernicus_portrait}, Wikimedia Commons.</figcaption>
</figure>

**Kepler: The Laws of the Planets.** \citeauthorlastnameand{keplerastronomianova} spent seventeen years analysing the observations of the Danish astronomer Tycho Brahe, the most precise naked-eye measurements ever made, to find the shape of Mars's orbit. In \citetitle{keplerastronomianova} (\citeyear{keplerastronomianova}), he announced his first two laws: planetary orbits are **ellipses** with the Sun at one focus, and a line from the Sun to a planet sweeps out equal areas in equal times. In \citetitle{kepler1619harmonices} (\citeyear{kepler1619harmonices}), published in Linz, he announced the third law: the square of a planet's orbital period is proportional to the cube of its semi-major axis. Kepler's laws were *empirical*: they described what the planets do, not why. The "why" would wait for Newton.

**Galileo: The Method and the Telescope.** \citeauthorlastnameand{galileosidereus}'s \citetitle{galileosidereus} (\citeyear{galileosidereus}), published in Venice in March 1610, reported the first telescopic observations of the night sky: the moons of Jupiter, the phases of Venus, the mountains of the Moon, the innumerable stars invisible to the naked eye. The moons of Jupiter were the decisive observation: if Jupiter has its own satellites, then not everything orbits the Earth, and the Ptolemaic system is false. But \citetitle{galileosidereus} was only the beginning. In \citetitle{galileodialogo} (\citeyear{galileodialogo}), the \citetitle{galileodialogo}, published in Florence in Italian (not Latin) to reach a wider audience, Galileo argued for the Copernican system and against the Aristotelian physics of natural places and uniform circular motion. The book was condemned by the Roman Inquisition in 1633; Galileo was forced to abjure and spent his remaining years under house arrest. But the method he embodied, the subordination of authority to observation, of received doctrine to experiment, was the deeper revolution, and it could not be suppressed.

**Bacon: The Method of Science.** \citeauthorlastnameand{bacon1620novumorganum}'s \citetitle{bacon1620novumorganum} (\citeyear{bacon1620novumorganum}) proposed an inductive method for the advancement of learning: begin with careful, systematic observation of particulars; ascend by gradual generalization to axioms and then to general laws; test the resulting theories by further observation. Bacon's method was not, in practice, the method that the scientists of the 17th century used (they were largely hypothetico-deductive, like Galileo and Newton), but it established the *ideal* of science as a progressive, cumulative, evidence-driven enterprise, an ideal that the Royal Society, founded in 1660, was created to institutionalize.

**Descartes: The Machine and the Doubt.** \citeauthorlastnameand{descartes1637discours}'s \citetitle{descartes1637discours} (\citeyear{descartes1637discours}) began with a method of systematic doubt: doubt everything that can be doubted, and see what remains. What remains is the thinking self, the *cogito*: "I think, therefore I am." The second part of the work, \citetitle{descartesgeometrie}, introduced the **analytic geometry** that unites algebra and geometry: a curve is an equation; a point is a pair of numbers. This is the conceptual foundation of every coordinate system in which a neural network's weight space is now visualized.

But it was the suppressed \citetitle{descartes1664lemonde} (\citeyear{descartes1664lemonde}), published posthumously, that contained the deeper displacement. Descartes proposed that the physical world, including the human body, is a **machine** (*horologium*): a self-operating mechanism governed by the same mechanical laws as a clock. Animals are automata; the body, after death, is a machine that has stopped. The *soul* (or mind, *res cogitans*) is non-physical and cannot be a machine. But the *body* is. This is the seed of the "brain as computer" idea: if the body is clockwork, then the question "can the thinking part also be a mechanism?" becomes coherent. Descartes kept the soul off the machine, but he put the organism on it. The step from "the body is a machine" to "the brain is a computer" was taken, in mathematics, by \citeauthorlastnameand{mccullochpitts1943} in \citeyear{mccullochpitts1943}; in engineering, by the designers of the first neural networks.

**Newton: The Unification.** \citeauthorlastnameand{newtonprincipia}'s \citetitle{newtonprincipia} (\citeyear{newtonprincipia}), published for the Royal Society in London with the imprimatur of Samuel Pepys and financed and edited by Edmond Halley, is the single most important work in the history of physical science. The *Principia* unified terrestrial and celestial mechanics under a single law: the **law of universal gravitation**, $F = G \frac{m_1 m_2}{r^2}$, and the three **laws of motion**. Kepler's empirical laws became *consequences* of a deeper principle. The Moon falls toward the Earth with the same acceleration that an apple falls with; the planets orbit the Sun for the same reason that a stone whirled on a string does not fly off. The universe is a **deterministic machine**: given the positions and velocities of all particles at one instant, the entire future and past is fixed by the laws of motion. This is **Laplace's demon** in embryo: the intellect that, knowing all forces and positions, could compute the entire future and past of the universe from a single formula. The demon passage appears in Laplace's \citetitle{laplace1814essai} (\citeyear{laplace1814essai}).

The *Principia* also contained the first rigorous formulation of **calculus** (independent of Leibniz's), the mathematical machinery for describing change. Without calculus, there is no differential equation; without differential equations, there is no differential geometry, no action principle, no variational method, and no of the optimization algorithms that train a neural network.

**Leibniz: The Calculus of Reasoning.** \citeauthorlastnameand{leibniz1686calculus} was working on a project that Newton never conceived: a **universal characteristic** (*Characteristica Universalis*), a formal language in which all concepts are expressed as symbols and all reasoning is performed as calculation. The idea is that all reasoning is, at bottom, a form of computation. The \citetitle{leibniz1666combinatoria} (\citeyear{leibniz1666combinatoria}) articulated the ambition: "If disputes should arise between scholars, it would be unnecessary for them to argue with one another... They can say, let us calculate". The \citetitle{leibniz1686calculus} (\citeyear{leibniz1686calculus}) developed the logical analysis of notions and truths that would, three centuries later, become the foundation of formal logic and, ultimately, of the logic gate.

Leibniz also independently invented the **calculus** (derivatives and integrals) in the 1670s, publishing his notation ($\frac{dy}{dx}$, $\int$) in 1684, three years before Newton's *Principia*. The priority dispute that followed was bitter and prolonged, but the substance of the contribution is clear: Leibniz's notation, still in use today, was the one that proved more general and more suitable for computation.
</div>

<div class="md" data-depth="40">
### The Mathematical Infrastructure of Computation

The Scientific Revolution provided the *physical* model of the world. The *mathematical* infrastructure for modern computation was built in parallel, by people working on problems that had nothing to do with machines:

**Probability: The Calculus of Uncertainty.** In 1654, the Chevalier de Méré, a professional gambler, posed a question to \citeauthorlastnameand{pascalfirmat1654}: how should the stakes in an interrupted game of dice be fairly divided? The correspondence that followed, between Pascal and Fermat, is the founding document of **probability theory**. \citeauthorlastnameand{huygens1657ratiociniis}'s \citetitle{huygens1657ratiociniis} (\citeyear{huygens1657ratiociniis}), the first book on probability, introduced **expected value** as the central concept.

\citeauthorlastnameand{bayes1763essay} died in 1761, leaving behind a manuscript, "An Essay towards Solving a Problem in the Doctrine of Chances," which his friend Richard Price discovered and published in the *Philosophical Transactions of the Royal Society* in \citeyear{bayes1763essay}. The essay solves a problem of **inverse probability**: given the data, what is the probability of the hypothesis that generated it? This is **Bayesian inference**, and it is the mathematical engine of every probabilistic machine learning model, from the Perceptron's update rule to the variational autoencoder.

\citeauthorlastnameand{laplace1812analytic}'s \citetitle{laplace1812analytic} (\citeyear{laplace1812analytic}) independently derived and generalized Bayes's result, unified probability with the theory of errors, and applied it to astronomical prediction. His \citetitle{laplace1814essai} (\citeyear{laplace1814essai}) added the **Laplace demon** and the **central limit theorem**, the result that the sum of a large number of independent random variables tends toward a Gaussian distribution. The central limit theorem is the reason that **backpropagation** works: the gradient of a loss function over millions of parameters is a sum of many small, roughly independent contributions, and its distribution is approximately Gaussian, which is why the stochastic gradient estimator is so effective.

**Logic as Algebra: The Bridge to Circuits.** In 1847, \citeauthorlastnameand{boole1847analysis} published \citetitle{boole1847analysis}, the first attempt to reduce logic to algebra. In \citetitle{boole1854laws} (\citeyear{boole1854laws}), he gave the definitive statement: logic *is* an algebra of 0/1 quantities, in which the operations of AND, OR, and NOT correspond to multiplication, addition, and complementation. This is **Boolean algebra**, and it is the algebra of the logic gate.

The bridge from Boolean algebra to physical circuits was built by \citeauthorlastnameand{shannon1938relay} in his MIT master's thesis, "A Symbolic Analysis of Relay and Switching Circuits," published in the *Transactions of the AIEE* in \citeyear{shannon1938relay}. Shannon showed that Boole's algebra is **isomorphic** to the algebra of two-state electrical circuits: AND is switches in series; OR is switches in parallel; NOT is an inverter. A logical formula can be *wired into a physical circuit*, and the circuit can *compute* the truth value of the formula. This is the moment at which logic became hardware. Without Shannon's 1938 thesis, the digital computer is a philosophical curiosity; with it, it is an engineering discipline.

**Information: The Quantification of Signal.** In \citeyear{shannon1948communication}, \citeauthorlastnameand{shannon1948communication} published "A Mathematical Theory of Communication" in the *Bell System Technical Journal*, formalizing everything the telegraph and cryptography had intuited but never measured. **Information** is a quantifiable, measurable, transmissible quantity. The unit is the **bit**. **Entropy** measures the average information in a message. **Channel capacity** is the maximum rate at which information can be transmitted reliably over a noisy channel. The **channel coding theorem** guarantees that reliable communication is possible up to a fundamental limit. Shannon's 1948 paper is the theoretical foundation of every error-correcting code, every compression algorithm, and every communication protocol that carries the weights of a language model across the internet.

### The Convergence

The transition from mythos to computation is not one invention but the **convergence of five independent intellectual revolutions**:

| Revolution | Key Figures | Concept Contributed | Where It Lives in an LLM |
|---|---|---|---|
| **Classification** (Aristotle → Linnaeus → Darwin) | Aristotle, Linnaeus, Darwin | Discrete, nested, ranked categories; then the **tree** | Type systems; hierarchical organization of information |
| **Mechanism** (Descartes → Newton → Laplace) | Descartes, Newton, Laplace | The world (incl. the brain) as a **deterministic, rule-governed mechanism** | The computer as a mechanism; the "brain as computer" idea |
| **Probability** (Pascal/Fermat → Bayes → Laplace) | Pascal, Fermat, Bayes, Laplace | A calculus of **uncertainty** | Statistical learning; inference under noise; all of probabilistic ML |
| **Logic as Algebra** (Boole → Shannon) | Boole, De Morgan, Peirce, Shannon | Logic as **symbolic algebra** → realizable in **switches** | The logic gate; the digital circuit; computation as wired logic |
| **Information** (Telegraph → Shannon 1948) | Morse, Shannon | **Information** as a quantifiable, transmissible quantity | The bit; coding; error correction; the "content" of data |

Each of these revolutions was driven by problems that had nothing to do with computation: how to classify the animals of the known world, how to justify the divine order, how to divide the stakes in an interrupted game, how to wire a telegraph switch, how to measure the capacity of a communication channel. Yet together, they produced the *mental landscape* in which the idea of a machine that reasons became not only possible but inevitable. The LLM is the endpoint of a convergence that began when a Greek philosopher in Miletus looked at the sea and decided that it did not need a god to explain it.
</div>

<div class="md">
Ideas alone do not compute. Every inference rests on a scaffold of discoveries made by people who never imagined a machine writing poetry — the displaced prerequisites that fill the rest of this history.
</div>

<div class="mn-quiz mn-quiz--checkpoint" data-quiz="untold_history_i-cp1" data-depth="60"><script type="application/json">{"title": "Checkpoint: from mythos to logos", "questions": [{"q": "Which medieval picture of the world left computation the intuition of discrete, nested, ranked categories — a “level of abstraction” and a “class”?", "options": ["The Great Chain of Being (scala naturae)", "The Ptolemaic system of epicycles and deferents", "The four humours of the human body", "The celestial music of the spheres"], "answer": 0, "explain": "A fixed hierarchy from minerals through plants, animals and humans up to God — rigid, but it trained the habit of thinking in nested classes."}]}</script></div>

<div class="md" data-depth="80">

## From Foragers to Civilisations: The Sedentarisation That Made Computation Thinkable

The **Neolithic Revolution**, the wide-scale shift from nomadic foraging to settled agriculture beginning around 11,700 years ago, is the largest single change in the human niche since the spread of *Homo erectus*. The very idea that such a prehistoric shift could be called a *revolution* comes from **V. Gordon Childe** (\citeauthor{childe1936man}), who argued in his 1936 *Man Makes Himself* that the British population curve between 1750 and 1800 turns "through an angle of about 30°," and that comparable kinks far enough back in prehistory deserve the same name (\cite[Childe 1936, ch. 1]{childe1936man_txt}). He later labelled two of those kinks the **Neolithic Revolution** and the **Urban Revolution** (\cite[Childe 1950]{childe1950urban}). Without **sedentarisation** (*Sesshaftwerdung*), none of the intellectual and material prerequisites of modern computation could have emerged.

</div>

<div class="md" data-depth="80">

### From foraging to farming

For the vast majority of their existence, humans were foragers: small, mobile bands that owned few possessions and consumed food within days of gathering it. Australian Aboriginal foragers of the Western Desert, ethnographically studied in the twentieth century, sustained extraordinarily detailed oral traditions for at least 65,000 years — but the lifestyle imposed a hard ceiling on every other dimension of accumulation.

</div>

<div class="md" data-depth="80">

Without stored food, there could be no fixed residence, no pottery, no granaries, no dense craft specialisation, no civic buildings, no writing, no standing armies, no taxation — and no libraries, no schools, and no project that outlasted the working life of a single forager.

</div>

<div class="md" data-depth="80">

The change began with the climate. As the Pleistocene ice sheets melted, the climate wobbled through a final cold snap (the **Younger Dryas**, ~10,900–9,700 BCE) and then settled into the long, warm, stable interval we still inhabit, the **Holocene**. What made the **Fertile Crescent** special was not a single miracle crop but a *package* of eight wild species — the **Neolithic founder crops** identified by **Daniel Zohary** with Maria Hopf and later Ehud Weiss (\cite[Zohary, Hopf & Weiss 2012]{zoharyhopf2000domestication}): the cereals emmer, einkorn, and barley; the pulses lentil, pea, chickpea, and bitter vetch; and the fibre plant flax.

</div>

<div class="md" data-depth="80">

The earliest secure evidence for cultivated, morphologically domesticated emmer and einkorn comes from sites in the Fertile Crescent at roughly 9500 BCE, before pottery, before towns, and before writing. Sheep, goats, cattle, and pigs followed; stored grain and managed herds made a year-round sedentary diet possible for the first time.

</div>

<div class="md" data-depth="80">

### The first towns

Sedentarisation preceded agriculture, not the other way around. The site of **Jericho** (\cite[Kenyon 1957]{kenyon1957digging}), in the West Bank near a perennial spring, has stone-walled occupation layers beginning in the **Pre-Pottery Neolithic A** around 9500 BCE — earlier than full cereal domestication. Its Neolithic tower (c. 8000 BCE, ~8.5 m tall) is one of the oldest stone monuments on Earth, and its surrounding wall and ditch are the earliest known example of **fortification**, a built structure whose purpose is to defend a *fixed place*.

</div>

<div class="md" data-depth="80">

A few hundred kilometres north, in the Konya plain, **Çatalhöyük** (\cite[Mellaart 1967]{mellaart1967catal}) was occupied from roughly 7500 to 5600 BCE and at its peak housed somewhere between 600 and 8,000 people, the largest known Neolithic proto-city. The second, much longer campaign under **Ian Hodder** (1993–2018) overturned Mellaart's "Mother Goddess" reading: only one of ~2,000 figurines matched the Mother Goddess style, fewer than five percent depicted women, and the houses were remarkably uniform in size with no clear hierarchical elite (\cite[Hodder 2006]{hodder2006leopard}).

<figure style="max-width: 900px; margin: 1.5em auto; text-align: center;">
    <img src="image.php?f=catalhoyuk.jpg&w=1000" alt="Excavated mudbrick houses at Çatalhöyük, tightly clustered with roof access and no streets between them" style="width: 100%; height: auto; border-radius: 6px;" />
    <figcaption class="md">The \citealternativetitle{img_catalhoyuk} (CC BY-SA 4.0): the excavated mudbrick houses of Çatalhöyük, packed together with no streets between them and entered through openings in the roof. At its peak the settlement held several thousand people in one continuous fabric of rooms. Source: \citeauthor{img_catalhoyuk}, \citeyear{img_catalhoyuk}, \citealternativetitle{img_catalhoyuk}, Wikimedia Commons.</figcaption>
</figure>

</div>

<div class="md" data-depth="80">

### Buildings: From Monument to Server Hall

The first towns were already a new kind of building: a wall, a granary, a shared ditch. Architecture became a technology in its own right when people began to build for permanence and for an audience. Göbekli Tepe in southeastern Turkey, inhabited from about 9500 to 8000 BCE, is the clearest early case: large circular enclosures with T-shaped limestone pillars, some carved with animals, raised before pottery, writing, or the wheel. The pillars are among the world's oldest known megaliths, and the site shows that monumental construction came early in the Neolithic (\cite[Göbekli Tepe, 2026]{gobekli_tepe_wiki}).

Stonehenge, built in phases from about 3100 to 1600 BCE, turned the same impulse into an astronomical instrument: the sarsen circle is aligned to the solstices, and the lintels are held by mortise-and-tenon joints (\cite[Stonehenge, 2026]{stonehenge_wiki}). The Great Pyramid of Giza, built around 2600 BCE, held the title of the world's tallest human-made structure for more than 3,700 years (\cite[Great Pyramid of Giza, 2026]{great_pyramid_wiki}). Each step required a new kind of organization: quarrying, transport, scaffolding, and a workforce fed by a surplus.

The Romans added the arch, the vault, and a concrete that could set under water. The Pantheon, completed around 126 CE, is still the largest unreinforced concrete dome in the world, a 43-metre span with an open oculus (\cite[Pantheon, 2026]{pantheon_wiki}). Roman builders did not need steel; they needed geometry and a material that could be poured into a curved form. The Gothic builders of the 12th century pushed the same logic upward with pointed arches, rib vaults, and flying buttresses, turning walls into windows and stone into light (\cite[Gothic architecture, 2026]{gothic_architecture_wiki}).

The industrial revolution changed the material and the scale. Cast iron, then steel, let a frame carry the load while the wall became a skin. The Home Insurance Building in Chicago, completed in 1885, is often called the first skyscraper because its steel frame carried both the floors and the exterior (\cite[Home Insurance Building, 2026]{home_insurance_building_wiki}). The elevator, the electric light, and the telephone made the tall building usable; the tall building made the city vertical.

The newest building type is the data center, a building whose main product is computation. Its history begins with the room-sized machines of the 1940s, such as ENIAC, and runs through the air-conditioned mainframe halls of the mid-20th century to the hyperscale campuses of the early 21st, which can hold thousands of servers and cover millions of square feet (\cite[Data center, 2026]{data_center_wiki}). In an AI training cluster, the architecture is designed around power delivery, cooling, and the weight of racks, not around the people who work there. The building has become a machine for keeping other machines alive. The same chain that began with a windbreak and a hearth now ends in a hall of fans and cables.

<figure style="max-width: 900px; margin: 1.5em auto; text-align: center;">
    <img src="image.php?f=server_room.jpg&w=1000" alt="Rows of server racks in a data center, with cabling and cooling infrastructure" style="width: 100%; height: auto; border-radius: 6px;" />
    <figcaption class="md">The \citealternativetitle{img_server_room} (CC BY-SA 3.0): a server room, the latest stage of the building. Racks of machines replace rooms of people, and the architecture is organized around power, cooling, and cable runs. Source: \citeauthor{img_server_room}, \citeyear{img_server_room}, \citealternativetitle{img_server_room}, Wikimedia Commons.</figcaption>
</figure>

</div>

<div class="md" data-depth="80">

### The Urban Revolution and the metals

Childe's second coinage, the **Urban Revolution** (\cite[Childe 1950]{childe1950urban}), names what happened around 4000 BCE in southern Mesopotamia: the small farming villages of the Uruk period coalesced into cities. **Uruk** itself grew to perhaps 50,000 inhabitants by 3100 BCE; comparable trajectories played out in Egypt, the Indus valley, the Yellow River basin, and later Mesoamerica.

</div>

<div class="md" data-depth="80">

In a 1950 *Town Planning Review* paper, Childe listed ten diagnostic features of the first cities — large population, full-time specialists, concentration of surplus, monumental architecture, a ruling class freed from manual labour, systems of recording and writing, exact and predictive sciences, representational art, long-distance trade, and a state organisation based on residence rather than kinship (\cite[Childe 1950]{childe1950urban}) — almost every one of which is a step in the chain that ends at a printed circuit.

</div>

<div class="md" data-depth="80">

Cities needed metal. The **Bronze Age** — Near East c. 3300–1200 BCE — ran on long-distance trade in tin and copper; Childe, in *Man Makes Himself*, makes the deeper argument about why: "The bronze axe which replaces it is not only a superior implement, it also presupposes a more complex economic and social structure. The casting of bronze is too difficult a process to be carried out by anyone in the intervals of growing or catching his food or minding her babies. It is a specialist's job, and these specialists must rely for such primary necessities as food upon a surplus produced by other specialists. Again, the copper and tin of which the bronze axe is composed are comparatively rare, and very seldom occur together. One or both of the constituents will almost certainly have to be imported. Such importation is possible only if some sort of communications and trade have been established and if there is a surplus of some local product to barter for the metals" (\cite[Childe 1936, ch. 1]{childe1936man_txt}).

</div>

<div class="md" data-depth="80">

**Iron**, which began to displace bronze around 1200 BCE, was for a long time the *inferior* metal: more abundant, but harder to smelt and cast. Its decisive advantage was *availability*, and the **Iron Age** accordingly democratised the tools bronze had reserved for elites. Childe's principle: each of these shifts is, in his precise sense, a "revolution" — a measurable upward kink in the population curve.

</div>

<div class="md" data-depth="80">

### Writing, law, libraries

The single most consequential innovation of the Urban Revolution for this lesson is **writing**. It emerged not from literary ambition but from bookkeeping.

</div>

<div class="md" data-depth="80">

In **Denise Schmandt-Besserat**'s reconstruction, the first system was a set of small shaped clay **tokens** — cones, spheres, disks, cylinders — in use across the Near East from the eighth millennium BCE. Her original 1978 paper in *Scientific American* put the thesis crisply: "Long before the Sumerians invented writing, accounts in western Asia were kept with clay tokens of various distinctive shapes. It appears that the tokens gave rise to the Sumerian ideographs" (\cite[Schmandt-Besserat 1978]{schmandtbesserat1978}; \cite[Schmandt-Besserat 1992]{schmandtbesserat1992}; \cite[Schmandt-Besserat 1996]{schmandtbesserat1996}).

</div>

<div class="md" data-depth="80">

Tokens sealed inside clay *bullae* were marked on the outside with their own shapes — the first case of a physical record carrying its own verification. Around 3300 BCE, in Uruk IV, the envelope was dropped for a flat tablet on which the token shapes were impressed directly; by 2600 BCE the picture-shapes had been replaced by the wedge-shaped marks we call **cuneiform**, from the Latin *cuneus*.

</div>

<div class="md" data-depth="80">

Cuneiform was the first of five independent inventions of writing: Egyptian **hieroglyphs** (c. 3200 BCE), undeciphered Indus script (c. 2600 BCE), Shang Chinese oracle-bone characters (c. 1250 BCE), and Mesoamerican **Maya** (c. 300 BCE).

</div>

<div class="md" data-depth="80">

The next question after cities was how to make a king's word outlast the king. The **Code of Hammurabi** (\cite[Roth 1997]{roth1997lawcollections}; \cite[Scheil 1902]{scheil1902code}) is the earliest preserved answer: a basalt stele ~2.25 m tall, inscribed in Old Babylonian Akkadian around 1753 BCE, rediscovered at Susa in 1901, edited by the Dominican priest **Jean-Vincent Scheil** in 1902, and now in the Louvre.

</div>

<div class="md" data-depth="80">

Its 282 case-form laws cover everything from a surgeon's fee to *lex talionis* — "an eye for an eye." The principle most modern readers remember is the second; the more durable contribution is structural: a body of law, made public on a monument in every major city of the empire, that could be cited after the king's death.

</div>

<div class="md" data-depth="80">

**Writing** and **coinage**, the two abstractions that let information and value outlive their physical carriers, are the ancestors of every spreadsheet, database, and general ledger an LLM is ever trained on. Where both coexisted, libraries appeared: the **Library of Alexandria** (\cite[El-Abbadi 1990]{elabbadi1990life}; \cite[Canfora 1990]{canfora1990vanished}), founded under the Ptolemies, held between 400,000 and 700,000 papyrus scrolls by the second century BCE — every Greek book that could be found, copied on demand, and held under one roof for cross-reference by Zenodotus, Eratosthenes, Aristarchus, and Hypatia. Its destruction, gradual across several centuries, is one of the great unrecoverable losses of human knowledge.

</div>

<div class="md" data-depth="80">

### Why sedentarisation is a prerequisite of AI

Strip any one element out of this chain and the rest cannot stand. No agriculture, no fixed residence; no fixed residence, no pottery, no granary, no city; no city, no specialised scribal class; no scribal class, no writing; no writing, no codified law, no coinage, no algebra, no astronomy accurate enough to predict eclipses, no geometry accurate enough to survey after a Nile flood, no library, no encyclopedia, no standard mathematical notation, no "algorithm" in the modern sense.

</div>

<div class="md" data-depth="80">

Each step was made for reasons that had nothing to do with computation. Yet the chain they collectively built is the chain on which every calculator, database, operating system, and large language model rests. A language model is a model of human *language*, and human language was *first made durable* by the scribes of Sumer.

</div>

<div class="md" data-depth="80">

The grammatical categories of Akkadian and Sumerian, the case system of Latin, the inflectional morphology of ancient Greek, the tonal layers of Middle Chinese, the analytic structure of Old English — all of these are inside the corpus on which an LLM is trained, because they were inside the libraries that writing built, that agriculture made possible, that the cities of the first urban revolution sustained. Take the chain away and the corpus thins to oral memory; take the oral memory away and the model has nothing to model.

</div>

