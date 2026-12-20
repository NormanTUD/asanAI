# The Platonic Representation Hypothesis: Convergence, Universality, and Alignment Across Models and Modalities

**Research report for a mechanistic-interpretability project on small synthetic-world models and HF-model comparison.**  
Date: 2026-12-20. All arXiv identifiers below were checked against arXiv abstract/HTML pages or the arXiv API; non-arXiv classics were checked against the publisher/proceedings page. This is a literature review, not an application-code specification.

---

## 0. Executive orientation

The Platonic Representation Hypothesis (PRH) is best treated as a **family of claims**, not one hypothesis. It can mean:

1. **Weak/relational PRH:** independently trained models converge on the same *neighborhood structure*—“which stimuli are related to which.”
2. **Global/metric PRH:** they converge on the same *metric geometry*—distances, angles, and kernel structure, up to rotation/scale.
3. **Causal/functional PRH:** the shared geometry is usable—representations can be translated, stitched, or steered across models and modalities.
4. **Theoretical PRH:** there is a proof that a particular learning setup must converge to a shared representation.

The 2024 PRH paper is deliberately broad, but its headline empirical metric is **mutual k-nearest-neighbor overlap**, a coarse, local, ordinal measure [1]. That is important: the original evidence is much better suited to weak/relational convergence than to global metric identity. Later work has sharpened exactly this distinction. The most defensible summary of the 2024–2026 literature is:

> **There is substantial evidence for coarse relational and sometimes causal convergence in controlled shared-world settings. There is much weaker evidence for fine-grained global metric convergence “in the wild,” and the strongest theoretical proofs rely on assumptions that real data violate.**

This report documents the evidence, the metrics, the counterexamples, and the design implications.

---

## 1. The original PRH: exact claims, evidence, metrics, and limitations

### 1.1 The claim

Huh, Cheung, Wang, and Isola argue that representations in deep networks are converging: over time, across architectures, across training objectives, and even across data modalities. Their central hypothesis is that there is an endpoint and a driver: different models are all trying to arrive at a **representation of reality**, meaning a representation of the joint distribution over events in the world that generate observations [1].

The paper’s idealized picture is:

- There is a sequence of world events $Z = [z_1,\dots,z_T] \sim P(Z)$.
- Each modality is a deterministic observation $X = \operatorname{obs}_X(Z)$, $Y = \operatorname{obs}_Y(Z)$, where observations are assumed **bijective** in the formal model.
- Representation learners recover a shared statistical model of $P(Z)$.
- As data, task diversity, and capacity increase, models should converge toward a common “platonic representation” [1].

The paper calls this an “Anna Karenina scenario”: all strong models are alike; each weak model is weak in its own way. The phrase is borrowed from Bansal et al.’s discussion of model stitching and convergent representations [29].

### 1.2 Evidence in the original paper

The PRH paper combines a literature survey with new empirical analyses.

**Prior evidence surveyed.** The paper cites model stitching [28,29], zero-shot relative representations [24], cross-modal linear stitching, “Rosetta neurons,” and brain-model alignment. The recurring pattern is that different architectures/objectives can be functionally compatible, especially at early or intermediate layers, even when weights are not comparable [1].

**Vision–vision alignment.** The authors evaluate **78 vision models**: ViT variants (tiny to giant; ImageNet-21k classification, MAE, DINO, CLIP, ImageNet-12k fine-tuning), one random ResNet-50, ResNet-50s trained contrastively on ImageNet-1k/Places-365 and nine synthetic datasets, and ResNet-18s trained with alignment/uniformity on ImageNet-100, Places-365, and 47 synthetic/realistic datasets. They evaluate representation quality with linear probes on 19 VTAB tasks. Alignment is measured with **mutual $k$-NN** ($k=10$) on 1,000 Places-365 validation images. Models that solve more VTAB tasks form a tighter alignment cluster; UMAP of model–model alignment distances shows competent/general models close together [1].

**Cross-modal alignment.** They compare language models and vision models on **WIT-1024**: 1,024 Wikipedia image–caption pairs. For vision they use class-token features per layer; for language they average-pool each layer; they L2-normalize and truncate feature components above the 95th percentile, then maximize over layer pairs (BrainScore-style). The main result: better language models (higher $1-\text{bits-per-byte}$ on 4M OpenWebText tokens) align more with vision models, and better vision models align more with language models. CLIP models, explicitly trained with language supervision, align more, but alignment falls after ImageNet classification fine-tuning [1].

**Absolute alignment is low.** The paper explicitly notes that cross-modal alignment rises but only reaches **0.16** on the mutual $k$-NN metric, whose maximum is 1. Whether 0.16 is “strong alignment plus noise” or “poor alignment with major structure unexplained” is left open [1]. This is a crucial caveat too often lost in citations of the paper.

**Alignment predicts downstream performance.** Alignment to DINOv2 correlates with HellaSwag (roughly linear) and GSM8K (an “emergence-like” curve), with point radii proportional to model size [1]. This is correlational evidence, not causal evidence that alignment *causes* capability.

**Caption density.** Using Densely Captioned Images and LLaMA3-8B-Instruct to summarize captions at different lengths, denser captions produce higher average vision–language alignment. The interpretation is that denser captions make the text observation closer to a bijective view of the image [1].

**Metrics robustness.** Across the 78 vision models, several metrics (CKA, unbiased CKA, SVCCA, mutual $k$-NN, CKNNA, cycle/ edit-distance $k$-NN variants) have highly correlated rankings (all reported $p<2.24\times10^{-105}$). But cross-modal sensitivity depends on the metric and on the vision model’s training task. The authors’ initial CKA attempts showed only a weak trend; they chose mutual $k$-NN because CKA’s strict global kernel alignment may penalize unimportant differences between unrelated items [1]. This is one of the most honest and important methodological admissions in the paper.

### 1.3 The formal statistical-model argument

Section 4 of the paper gives a candidate formalization. For two observations $x_a,x_b$ co-occurring within a window, define the co-occurrence probability $P_{\text{coor}}(x_a,x_b)$ and the pointwise mutual information kernel

$$
K_{\mathrm{PMI}}(x_a,x_b)
=
\log\frac{P_{\text{coor}}(x_a,x_b)}{P(x_a)P(x_b)}.
$$

A contrastive learner with an NCE/InfoNCE objective learns a representation $f_X$ whose dot-product kernel approximates the log odds ratio; up to an offset and scale,

$$
\langle f_X(x_a), f_X(x_b)\rangle
\approx K_{\mathrm{PMI}}(x_a,x_b)+C.
$$

If the world is discrete and the observation maps are bijective, co-occurrence statistics are preserved across modalities: $K_{\mathrm{PMI}}$ for $X$ equals $K_{\mathrm{PMI}}$ for $Y$. Therefore contrastive learners on different modalities recover the same kernel. Under smoothness conditions, $K_{\mathrm{PMI}}+C$ is positive semidefinite, so an exact feature representation exists [1, Appendix F]. This is an elegant argument, but it is explicitly an *idealized* one: it requires bijective (or near-lossless) observations, and the paper says that lossy/stochastic observations and abstract concepts require a more nuanced theory.

The paper also offers three qualitative selective pressures: **multitask scaling** (more tasks shrink the solution set), **capacity** (larger hypothesis classes are more likely to cover the optimum), and **simplicity bias** (larger models find simpler fits)—each stated as a hypothesis, not a theorem [1].

### 1.4 Limitations and counterexamples acknowledged in the paper

The paper is unusually explicit about limits:

- **Different modalities contain different information.** A caption cannot convey everything an image contains, and vice versa. The formal argument only applies to bijective projections; real observations are lossy/stochastic. A more accurate claim would cap alignment by the mutual information between modalities and by model capacity [1].
- **Not all domains are converging.** Robotics lacks standardized state representations and sufficient diverse data; the paper says it has not seen the same convergence there [1].
- **Sociological bias and the hardware lottery.** Researcher choices, human-centric goals, and hardware compatibility can create convergence that is not a unique representation of reality [1].
- **Special-purpose intelligences may not converge.** A narrow system can use shortcuts; PRH is a claim about broadly competent systems [1].
- **Measurement is unsettled.** The paper explicitly says there is active debate about alignment metrics and notes its own 0.16 ceiling [1].

These caveats are the seedbed for the 2025–2026 critique literature.

### 1.5 Official code and data

The official repository is `github.com/minyoungg/platonic-rep` (linked from the paper). It provides feature extraction and alignment scoring on the `minhuh/prh` dataset (`wit_1024`), and its `AlignmentMetrics.SUPPORTED_METRICS` includes `cycle_knn`, `mutual_knn`, `lcs_knn`, `cka`, `unbiased_cka`, `cknna`, `svcca`, and `edit_distance_knn`. The README reports a **12 language models × 17 vision models** score matrix for `wit_1024`, $k=10$. The metric implementations are useful because they make the exact operational choices transparent: mutual $k$-NN is average per-row intersection over $k$; CKA supports linear and RBF kernels (default RBF $\sigma=1.0$, a bandwidth choice that should not be treated as universal) [1, code].

---

## 2. Theoretical follow-ups: what can actually be proved?

### 2.1 Perfect PRH in embedded deep linear networks (EDLN)

Ziyin and Chuang’s note [2] explains the “perfect PRH” proof for an **embedded deep linear network** (EDLN). The model is

$$
f_M(x)=M^O W_D\cdots W_1 M^I x,
$$

where the $W_i$ are trainable, $M^O,M^I$ are arbitrary invertible frozen matrices, and different networks can have different widths, depths, initializations, and invertible input views $Z_A,Z_B$ of the same underlying data. The label model is $y=V^*x+\epsilon$ with full-rank label noise $\epsilon$ [2].

The key move is to model finite-learning-rate/finite-batch SGD by the **entropic loss**

$$
L_{\text{ent}}(\theta)
=
\mathbb{E}[\ell(\theta,x)]
+
\eta\,\mathbb{E}\|\nabla_\theta \ell\|^2,
$$

where the gradient-norm term is an implicit-regularization/entropic force induced by discretization and gradient noise [2]. The theorem states that if widths are at least the rank of $V^*$ and both networks are at a global minimum of this entropic loss, then **every pair of layers** within $A$, within $B$, and across $A,B$ is perfectly aligned in the sense that

$$
c_0\,h_A(x_1^A)^\top h_A(x_2^A)
=
h_B(x_1^B)^\top h_B(x_2^B)
\quad\text{for all }x_1,x_2.
$$

That is a CKA-style kernel identity, not just a local neighborhood match. The surprising part is that **most global minima of the empirical loss are not Platonic**; SGD’s entropic term selects the Platonic ones. The proof therefore locates convergence in the **optimization dynamics**, not merely in the objective or in “capacity” [2].

The same note lists six ways the perfect result breaks [2]:

1. **Weight decay** balances layer norms in a way that makes intermediate layers depend on the arbitrary input transform $Z_A$.
2. **Gradient flow** conserves initialization-dependent quantities; different initializations give different spectra.
3. **Label transformations** (even invertible ones) change the noise spectrum and break invariance.
4. **Saddle/local minima** are low-rank approximations and are not perfectly aligned.
5. **Data discrepancy/heterogeneity**—modality-specific unique features—destroys universality unless labels depend only on the shared part.
6. **Edge of stability / progressive sharpening** is linked to the same entropic force and can make the Platonic solution arbitrarily sharp.

**Interpretation.** This is a genuine theorem, but it is a theorem about a linear model with a very specific noise/label structure and a very specific SGD limit. It is strong evidence that perfect alignment is *possible* and that optimization can select it; it is not evidence that real nonlinear multimodal networks satisfy the theorem’s premises. The six failure modes are as important as the theorem.

### 2.2 The JEPA Platonic representation theorem

Balestriero and LeCun [3] give a population theorem for joint-embedding predictive architectures (JEPAs). A finite world has states $z\in\mathcal{Z}$ with $p(z)>0$; modality $m$ observes an injective rendering $x=g_m(z)$. A JEPA encoder $f_m$ minimizes a prediction term on positive pairs $(g_m(z),g_m(z'))$ drawn from a symmetric distribution $\pi_m$ with both marginals $p$, plus a rotation-invariant anti-collapse term $\Omega$. With the predictor taken as identity, the objective is

$$
\mathcal{L}_m(f)
=
\mathbb{E}_{(z,z')\sim\pi_m}\ell\big(f(g_m(z)),f(g_m(z'))\big)
+
\Omega(f).
$$

If all modalities share the same positive-pair law $\pi$, and the population minimizer is **unique up to rotation** (which holds for second-order anti-collapse under a spectral gap), then every $f_m^\star\circ g_m$ minimizes the same world-state objective. Hence the encoders agree **up to one rotation** [3]. The spectral solution is the top eigenvectors of the normalized adjacency

$$
K_\pi = D^{-1/2}\Pi D^{-1/2},\qquad D=\operatorname{diag}(p),
$$

of the graph whose edges are positive pairs; uniqueness follows from a gap in the spectrum. The authors explicitly note that LeJEPA’s full SIGReg constraint is not covered by the uniqueness proof, and that real modalities are lossy [3].

The theorem is more general than EDLN—any number of modalities, any injective renderings, shared positives—but the price is that **the positive-pair distribution is doing almost all the work**. The paper makes this explicit:

- When positives differ, misalignment is bounded by how different the two positive-pair graphs are and by the spectral gap. Directions separated by large spectral gaps are protected; directions near the end of the spectrum need not align [3].
- A **good-view JEPA** draws positives from two observations of world states that the world itself relates. A **bad-view JEPA** draws corruptions of one observation (two crops of one image, two maskings of one sentence), which share nuisance. Bad views make the encoder spend dimensions on modality-specific nuisance, which no rotation can align. Next-token prediction is shown to be a bad-view JEPA [3].
- Empirically, good views align best, scale on web text, and require far fewer samples than next-token prediction (reported 42× fewer); a 109M text JEPA beats the language models tested on the PRH paper’s WIT benchmark, and a captioner whose only paired-data parameters are one rotation beats pair-free zero-shot baselines [3].

**The correction is essential.** Li [4] shows that for **same-state pairs**—pairs with $z=z'$ almost surely, which is the natural reading of two captions of the same image—the world kernel degenerates to $K_\pi=I$. Every eigenvalue is 1, the spectral gap disappears, and for $1\le k<d_z-1$ every centered whitened $h$ is a global minimizer. The uniqueness premise of the theorem fails; there are global minimizers with best-rotation residual as large as $2k$. The failure is **orbit-level**, not a small perturbation [4]. For caption pairs of one image, the injectivity premise also fails (captions are not injective renderings of a world state). Li concludes that several theorem claims lose their premise in the same-state limit, while Theorem 3 (the error bound) survives as a bound [4].

**Interpretation.** The JEPA theorem is a useful existence/identifiability result: *if* positive pairs are non-degenerate shared world-state pairs, and *if* the representation is unique up to rotation, the PRH follows. But the theorem does not establish that real caption pairs are such pairs, and the same-state correction shows why “two views of the same image” is not automatically a proof of Platonic alignment. The paper’s empirical results remain interesting, but the theorem’s premises are doing more work than the abstract suggests.

### 2.3 The lattice view: criteria at different levels

Shi et al. [10] propose a **Lattice Representation Hypothesis (LRH)** to organize the disagreement. Alignment criteria sit at different points of a lattice:

- global metric geometry (e.g., CKA, distances, correlations) is near the “top” (a stronger requirement);
- local neighbor overlap is near the “bottom” (a weaker requirement).

The PRH’s claimed convergence is agreement at the top, but much of its evidence comes from neighbor overlap near the bottom. The Aristotelian calibration result (next section) keeps the growth of neighbor overlap with model size but largely removes that of CKA; however, Shi et al. show that removing global convergence can come from **calibrating a maximum over layers**, so global convergence remains open [10]. They also argue that Back into Plato’s Cave’s collapse of neighbor overlap on larger evaluation sets is partly a fixed-$k$ effect, and that Structure over Geometry’s spanning-tree overlap largely repeats one-nearest-neighbor overlap [10]. Their experiments span dozens of pretrained vision/language models and thousands of synthetic runs.

This is a meta-point worth taking seriously: **“alignment” is not a single measurable quantity**, and claims should name the criterion. A debate between “local” and “global” is partly a debate about which order of structure is being tested.

---

## 3. Empirical follow-ups 2024–2026: a field splitting into weak and strong versions

### 3.1 The scale-calibration critique: Aristotelian Representation Hypothesis

Gröger, Wen, and Brbić [5] identify two confounders in representational similarity:

1. **Width confounder.** Interaction-matrix metrics (CKA/RSA-style) have a positive baseline under independence when the embedding dimension is large relative to sample size. Wider models can look more aligned simply because they live in higher-dimensional spaces.
2. **Depth confounder.** Many analyses search over all layer pairs and report the maximum (or best-matching layer). Taking a maximum over many comparisons inflates the reported score even under independence.

Their fix is a **permutation-based null-calibration framework** with finite-sample validity under exchangeability. For representations $X\in\mathbb{R}^{n\times d_x}$ and $Y\in\mathbb{R}^{n\times d_y}$ and a similarity score $s$, draw $K$ permutations $\pi_k$ of sample correspondence:

$$
s^{(k)}=s(X,\pi_k(Y)),\qquad
p=\frac{1+\#\{k:s^{(k)}\ge s_{\text{obs}}\}}{K+1}.
$$

The calibrated score is

$$
s_{\text{cal}}
=
\max\!\left(
\frac{s_{\text{obs}}-\tau_\alpha}{s_{\max}-\tau_\alpha},
0
\right),
$$

where $\tau_\alpha$ is the $(1-\alpha)$ quantile of the combined null/observed multiset. For layer selection, the same permutation must be applied to all layers, and the **aggregated statistic** (e.g., maximum) must be calibrated directly (“maxT”) [5]. They recommend $K\gtrsim200$ for stable thresholds.

The substantive result: after calibration, **global spectral similarity largely disappears**, while **local neighborhood similarity, but not local distances, retains significant cross-modal agreement**. They call the residual claim the **Aristotelian Representation Hypothesis (ARH)**: representations converge to shared local neighborhood relationships [5].

This is the single most important methodological paper for a tool that compares representations. It does not merely say “be careful with CKA”; it gives a null-calibration procedure and shows that the apparent global convergence in prior work is partly a scale/selection artifact. However, it does not show that all cross-modal structure is fake; it narrows the claim to local neighborhoods.

### 3.2 What actually converges: structure over geometry

You et al. [9] argue that the local/global comparison in [5] conflates two distinctions:

- **structural scale**: local vs global;
- **what is compared**: relational structure (which samples are related) vs metric geometry (quantitative distances/similarities).

They build a $2\times2$ framework. For global relational structure they introduce **$H_0$ skeleton overlap**: zero-dimensional persistent homology of a distance matrix yields a minimum spanning tree; comparing the trees compares global “which samples are connected” structure without requiring distances to agree. They also introduce distance-aware variants controlled by a threshold $\tau$: a relation counts only if the associated distances agree within $\tau$ [9].

Across vision–language models, **relational structure** aligns robustly at both local and global scales after calibration, and generally strengthens with model capacity. As distance agreement becomes stricter, alignment weakens and the capacity trend flattens. The pattern replicates under a Riemannian metric approximation and in video–text representations [9].

**Interpretation.** This sharpens the Aristotelian result: the robust signal is not merely “local”; it is **relational structure at multiple scales**. What does *not* robustly converge is **metric geometry**. This is a plausible resolution of the debate: models share a coarse relational skeleton of the world more than they share a common metric embedding of it.

### 3.3 The fine-grained/scale skepticism: Back into Plato’s Cave

Koepke et al. [11] re-examine the original evidence and argue it is substantially weaker than later citations suggest:

- The mutual $k$-NN metric on 1,024 text–image pairs captures only **coarse structure**.
- If $k$ is held fixed while the evaluation set grows, alignment collapses; to avoid this, $k$ must grow **proportionally to evaluation-set size**. That undercuts the claim of fine-grained convergence.
- The reported increase in alignment with language-model strength **saturates** for recent models.
- **One-to-one text–image pairing favors alignment**; alignment decreases with non-bijective data.
- Image and text representations do share coarse semantic structure, but neither stronger language models nor richer captions yield **fine-grained** alignment. Full representational convergence would require fine-grained alignment, which they do not find [11].

This is a direct counterpoint to the “scale will fix it” reading of PRH. It also identifies a concrete metric artifact: fixed-$k$ neighbor overlap is not scale-invariant in the evaluation-set size. A tool should report $k$ as a fraction of $n$ (or a range) and show the $k$-vs-alignment curve, not one $k$.

### 3.4 Does alignment emerge for the right reasons? Data redundancy and uniqueness

Tjandrasuwita et al. [15] study when implicit multimodal alignment emerges and whether it predicts performance. They vary data characteristics: modality similarity, and the balance between **redundant** and **unique** information. Their findings:

- With **perfect redundancy**, their results support the PRH: alignment emerges.
- As **unique information** and **heterogeneity** increase, alignment weakens, and alignment often fails to track performance.
- Increasing capacity can improve performance even when alignment does not emerge; alignment is not universally beneficial and its performance relation is dataset-dependent [15].

This is a crucial boundary condition. The PRH’s formal statistical argument assumes modalities are (near-)bijective views of the same reality; when modalities carry substantial unique information, there is no reason to expect full alignment, and failure is not evidence of a flawed model. A synthetic-world tool should therefore vary **shared vs unique information** explicitly and compute the information ceiling.

### 3.5 The “alignment illusion” in multimodal LLMs

Wang, Wang, and Ding [13] intervene on the visual stream of 13 MLLMs from five families (0.5B–72B parameters). Replacing projector-output visual tokens with Gaussian noise sharply reduces task accuracy, yet four standard scalar measures—CKA, SVCCA, MIR, and the leading principal-angle cosine—fail to consistently separate the corrupted stream from the original. They call this the **alignment illusion** and trace it to the shared language-model pathway: anisotropic MLP down-projections pull visual and text tokens toward common output directions, producing **weight-induced alignment** [13].

They introduce the **principal-angle gap (PA gap)**: the difference between the top two principal-angle cosines between visual and text subspaces. The PA gap distinguishes “leading-direction dominance” from broader overlap with structured visual content. Under graded visual corruption, the PA gap tracks task accuracy more consistently; under a structured but irrelevant image, it exposes regimes where internal geometry and accuracy come apart [13].

**Implication.** Layerwise CKA/SVCCA in multimodal models can be dominated by shared output directions and anisotropic projections. A high score is not, by itself, evidence that visual content is being integrated. For a tool comparing HF models, this is a warning: compare against **shuffled/noise visual controls** and inspect the **spectrum of principal angles**, not just a scalar.

### 3.6 Persistent misalignment and data-level counterexamples

Gideoni et al. [14] argue that some vision–language representations are **linearly unalignable** because the data themselves induce different similarity structures and different analogies. They claim this misalignment is an inherent property of the data and should persist regardless of scale or the complexity of the alignment map. They then construct a predictable generalization failure from this misalignment and show that more representationally aligned VLM backbones exhibit fewer failures. Their caveat is important: they intervene in one direction (showing misalignment can cause failures) and do not yet show that fixing the misalignment removes the failures [14].

This is a direct challenge to the strong PRH: if the data do not share a common similarity structure, no amount of scale can make the representations fully linearly alignable. It is consistent with the “unique information” boundary in [15]. It also distinguishes **data-level identifiability** from **optimization-level convergence**.

### 3.7 Domain-specific failure: astronomy

Duraphe et al. [12] test whether geometrically aligned astronomical representations are scientifically interchangeable. They analyze every layer from 36 pretrained models using cross-matched optical images, infrared images, and spectra. Findings:

- All 139 model–survey comparisons show significant local-neighborhood alignment somewhere in the network after accounting for the depth search.
- Alignment does **not** generally increase with network depth; it can be stronger for changes between consecutive computational blocks than for block outputs.
- Geometry-selected stages underperform label-selected stages in every image-transfer comparison.
- Every final HSC–COSMOS-Web model pair is aligned, yet **every redshift transfer has negative $R^2$** [12].

The conclusion is precise: models can recover a similar cross-survey **geometry** among astronomical objects without recovering a survey-invariant linear encoding of the **physical properties** tested. This is perhaps the cleanest counterexample to “aligned geometry implies shared physics.” It shows why a tool should include a **functional/scientific transfer** test, not only geometric similarity.

### 3.8 Domain-specific failure: mass spectrometry

Musielinski et al. [21] audit spectrum-to-molecule retrieval. Pretraining a spectrum encoder and a molecule encoder separately then aligning frozen representations—PRH-style—does not work as hoped. They show that some predictive objectives fix molecular identity without fixing the metric relating distinct molecules, and a candidate-based objective can reward a spectrum-independent prior over decoys. Simulated spectra outperform frozen geometry [21].

**Moral.** “Representations are separable” does not imply “representations are alignable.” The objective can determine identity while leaving the pairwise metric arbitrary. This is a useful concrete failure of the assumption that a good encoder plus a linear alignment is enough.

### 3.9 Positive controlled evidence: chess

Litman and Sejnowski [8] test PRH in chess, where positions have ground-truth value and public models differ widely in architecture, data, objective, and size. Models include square-token transformers, a convolutional network, and a transformer that reads the position as text; training includes human imitation, self-play, and distillation. Their initial prediction—outcome-trained networks would better recognize tempting blunders—failed: blunder decodability follows playing strength, not training regime. Direct tests of convergence:

- In middle layers, nearest neighbors are shared by each pair of models.
- A single learned linear map stitches early layers of one model into late layers of another, including a CNN stitched with a transformer, and the stitched models remain strong.
- Highly similar attention heads are learned independently across square-token transformers.
- Two networks with different architectures and data grow increasingly aligned with each other as they train [8].

This is strong evidence for a **controlled-domain** PRH: when the world (chess) is fixed and models are optimized for competence, different architectures/objectives converge to a shared internal representation. It is limited to one domain and one task distribution; it does not establish cross-domain or human-brain alignment.

### 3.10 Positive controlled evidence: world models

Li et al. [7] investigate PRH in world models. They propose a **Predictive Consistency Assumption**: optimizing a shared state-transition objective acts as a selective pressure toward a shared latent structure. Using DINO World Model (DINO-WM) and varying visual encoders to create heterogeneous models, they find that capable world models evolve geometrically similar internal structures; model stitching maps internal features of one world model to another with limited performance degradation [7].

This supports a mechanism-level claim: **shared predictive objectives** can drive convergence even when the encoder architecture differs. It also connects to the JEPA good-view idea: the objective’s positive/predictive structure matters, not just the data.

### 3.11 Positive causal evidence: Jacobian-space alignment

Murphy and Brostow [16] ask whether vision and language models converge not only in activations but in **how activations act on outputs**. At layer $\ell$, the Jacobian lens is

$$
J_\ell
=
\mathbb{E}_{x,p}\left[
\sum_{p'\ge p}
\frac{\partial h_{L,p'}}{\partial h_{\ell,p}}
\right],
$$

and each token/class $t$ has a J-lens vector

$$
v_t = J_\ell^\top u_t,
$$

where $u_t$ is the effective output readout vector. The collection $\{v_t\}$ is the model’s **J-space**. Across vision and language models, J-spaces converge up to a rotation. A single rotation fitted on a subset of words approximately maps one model’s J-space to another’s and generalizes to words/classes not used for fitting. A word vector rotated from a text-only LM into a VLM’s visual patch tokens changes the object the VLM reports, only in the image region where it is added; rotated into an image generator’s conditioning, it changes the generated object; rotated into an ImageNet classifier trained without text, it raises that object’s class score above almost all others [16].

They use debiased CKA on cosine kernels and orthogonal Procrustes on held-out concept splits. This is important because it moves beyond “representations are similar” to **“a rotation transfers causal control.”** It is stronger evidence for a functional PRH than activation CKA alone.

### 3.12 Positive evidence: brains

Marcos-Manchón et al. [17] learn subject-specific fMRI embeddings from the Natural Scenes Dataset using repeated stimulus presentations, without paired cross-subject samples. Independently learned spaces can be translated across subjects by unsupervised orthogonal rotations; synchronizing pairwise rotations into a shared latent space improves cross-subject retrieval [17].

López-Cardona et al. [18] review 25 fMRI-based studies from 2023–2025 and argue that model–brain alignment supports both PRH and an intermediate-layer advantage. This is consistent with a shared abstract structure, but it is not a direct test of the strong PRH: the spaces, stimuli, and metrics differ, and orthogonal rotation alignment can be found even when the underlying computations differ. It is best treated as convergent evidence for **shared geometry**, not proof of a shared Platonic reality.

### 3.13 The philosophical critique: RAH

Ramidi and Scharp [19] call the broader claim the **Representational Alignment Hypothesis (RAH)**: independently trained embeddings from text, vision, audio, and neural signals share an underlying geometry. They review two kinds of evidence: (i) internal structure comparison (RSA, topological data analysis) showing matching relational patterns without explicit mapping; and (ii) transformation-based alignment showing simple linear maps can bring spaces into correspondence. They argue that even after controlling for trivial preprocessing commonalities, a robust structural correspondence persists—but that the conclusion “this is a Platonic level of reality” is unjustified. They propose an alternative philosophical home in metasemantics and the symbol-grounding problem, and emphasize that all data are generated under human-specific conditions on Earth [19].

This is a useful corrective to over-reading PRH: shared structure could be a consequence of shared human data, preprocessing, and categorization, not a mind-independent world. A synthetic-world tool can partly escape this by generating its own worlds, but then the question becomes whether the synthetic world is rich enough to be “world-like.”

### 3.14 Relational identifiability in controlled bilingual models

Riemenschneider and Frank [20] study a controlled bilingual Transformer whose token-disjoint languages describe the same modular-arithmetic world. They find that the two languages can develop a shared answer subspace without aligning corresponding numbers. Cross-lingual alignment emerges selectively when the available relations constrain number correspondences: subtraction makes zero task-level identifiable and induces selective alignment, while an order-sensitive operation produces broad alignment across numbers. These patterns predict zero-shot cross-lingual transfer [20].

This is a beautiful controlled demonstration that **relational structure in the world can force identifiability**, and that alignment is not automatic—it depends on whether the data/relations rule out alternative correspondences. It supports a “Relational Identifiability Hypothesis,” a cousin of PRH, and is directly relevant to synthetic-world design: the world’s relational structure must be identifiable for convergence to have a target.

### 3.15 The “closer look”: layers, dimensions, and clean captions

Herbst et al. [6] investigate where alignment emerges across layers and representation dimensions, and re-examine the capability–alignment trend for newer models. They find the PRH capability–alignment trend persists for newer models **as long as captions are sufficiently clean and informative**. They also introduce unimodal and multimodal baselines: cross-modal alignment of unimodal models can surpass that of explicitly aligned VLMs, but remains substantially below the alignment observed for models of the same modality [6].

This is a qualified positive. It says the trend is not dead, but it is sensitive to caption quality and to the baseline chosen. “Cross-modal alignment beats an explicitly aligned VLM” is a useful benchmark; “cross-modal alignment is still far below same-modality alignment” is a reminder that the modality gap is real.

---

## 4. Universal geometry and embedding alignment methods

### 4.1 vec2vec and mini-vec2vec

**vec2vec** [22] learns to translate text embeddings from one model to another **without paired data, encoders, or predefined matches**. It uses space-specific input/output adapters, a shared backbone, adversarial losses at the embedding and latent levels, reconstruction, cycle consistency, and vector-space preservation. Quantitatively, it reports cosine similarity as high as **0.96** and perfect matching on over **8,000 shuffled embeddings**; the main in-distribution table reports cosine up to **0.92**, top-1 up to 100%, and mean rank near 1. It also shows that translated embeddings can be used for attribute inference and inversion, with security implications for vector databases [22].

The method is a constructive version of the “strong PRH”: if a universal latent geometry exists, unpaired translation should be possible. But the result should be interpreted carefully:

- The translator is flexible (GAN/MLP adapters); high alignment may reflect distributional matching capacity, not a unique shared latent.
- Evaluation uses paired data for *measurement* (not training); the method is unsupervised, but the claim of universality is strongest when the mapping generalizes to held-out texts and model pairs.
- The security result is a warning: **alignment methods can leak semantic content**; tools that align embeddings should consider privacy.

**mini-vec2vec** [23] constrains the translation to a **linear orthogonal** map and makes the pipeline stable and cheap. It:

1. clusters each embedding space and matches cluster centroids via a Quadratic Assignment Problem on pairwise cosine-similarity matrices;
2. represents each embedding by its relationships to the matched anchors (relative representations);
3. builds pseudo-parallel pairs by averaging nearest neighbors in the shared relative space and fits an orthogonal map by Procrustes;
4. refines with iterative closest point (ICP) and a clustering-based update, using exponentially smoothed orthogonal matrices.

The Procrustes step is

$$
W^\star = VU^\top,\qquad
U\Sigma V^\top=\operatorname{SVD}(A^\top B),
$$

for paired matrices $A,B$ [23]. This is a much stronger structural constraint than vec2vec: it tests whether the spaces are related by a rotation/reflection. The authors report it matches or exceeds vec2vec’s alignment at orders-of-magnitude lower cost, often on CPU [23].

**Lesson.** If the goal is to test PRH, prefer the **most constrained** alignment that still works: orthogonal/linear Procrustes with held-out validation. A flexible nonlinear translator that achieves high alignment is weaker evidence for shared geometry.

### 4.2 Relative representations

Moschella et al. [24] represent each sample by its similarity to a fixed set of **anchors**, rather than by absolute coordinates. Relative representations are invariant to latent isometries and rescalings, and they enable zero-shot model stitching and latent-space communication across architectures and modalities without additional training.

This is a conceptual bridge between PRH and practical alignment: if two spaces are related by an unknown isometry/scale, relative coordinates remove the nuisance. But the method assumes a shared anchor set and sufficient overlap in anchor semantics; if the anchors are not meaningful across models, the invariance is vacuous.

### 4.3 Model stitching

Lenc and Vedaldi [28] introduced stitching layers to test **equivalence** of representations: if an intermediate representation from model $f$ can be fed through a learned layer $h$ into the remaining layers of model $g$ and preserve performance, the representations are functionally compatible at that point. Bansal et al. [29] revisit model stitching and argue it reveals aspects of representations that CKA cannot; they use it to compare self-supervised and supervised models and to study the “Anna Karenina” scenario.

**Crucial distinction.** Stitching tests **sufficiency for a downstream task under a learned map**, not isometry. A high-capacity stitching layer can absorb differences; a low-capacity affine layer is a stronger test. Stitching can be high when CKA is low, and vice versa, because they ask different questions. For a PRH tool, stitching is a **functional homomorphism test**, not a substitute for representational geometry.

### 4.4 Linear mode connectivity and permutation alignment

Frankle et al. [33] show that SGD noise often leads to a **linearly connected minimum** for the same architecture: models trained with different data order/augmentation can be interpolated in weight space without a loss barrier. Ainsworth et al. [34] show that after accounting for **permutation symmetries** of hidden units, independently trained networks often lie in a single basin, and introduce Git Re-Basin to align permutations before merging.

This is a **weight-space** phenomenon, not a representation-space one. It requires the same architecture (and usually the same task), and it concerns optimization basins rather than cross-modal alignment. It is relevant as an analogy and as a confound: same-architecture models may align because of shared initialization/optimization geometry, not because of a shared world model. Do not cite LMC as direct evidence for PRH across architectures or modalities.

### 4.5 Older precursors

- **SVCCA** [26] compares representations by decomposing activations into singular vectors and applying CCA; it is invariant to affine transforms and was used to study learning dynamics and intrinsic dimensionality.
- **PWCCA** [27] improves CCA by weighting canonical correlations by their projection onto the output, separates signal from noise, and finds that networks that generalize converge to more similar representations than networks that memorize; wider networks converge more than narrow ones.
- **CKA** [25] shows that CCA and other invertible-linear-invariant statistics cannot meaningfully measure similarity when dimension exceeds sample count. CKA compares representational similarity matrices (kernels) and can identify correspondences across initializations. This is the key precursor to the modern “kernel alignment” view.
- **Convergent learning** [30] is an early feature-level study: some features are learned reliably across networks, others are not; units span shared low-dimensional subspaces but the specific basis vectors differ. This is a precursor to the “shared subspace, not shared coordinates” picture.
- **RSA** [35] formalizes comparison of representations via representational dissimilarity matrices (RDMs) and second-order isomorphism, with randomization tests. It is the ancestor of modern RDM/distance-matrix metrics.
- **Deep Bootstrap** [31] is a generalization framework comparing online (population) and offline (empirical) optimization. It is relevant to the “optimization vs capacity” debate, not direct evidence for representational convergence.
- **Universal approximation** [32] says a sufficiently wide one-hidden-layer network can approximate any Borel function. It is often invoked loosely in PRH discussions, but it is **not** a representation-convergence theorem: it says nothing about which representation SGD selects, whether representations are identifiable, or whether independently trained models align. The PRH is about inductive bias, data constraints, and optimization, not function-class expressivity.

---

## 5. Metrics: what each one measures and what confounds it

### 5.1 Definitions

Let $X\in\mathbb{R}^{n\times d_x}$ and $Y\in\mathbb{R}^{n\times d_y}$ be centered feature matrices for the same $n$ stimuli (or paired observations), and let $K=XX^\top$, $L=YY^\top$ be linear Gram matrices. For a kernel $\kappa$, let $K_{ij}=\kappa(x_i,x_j)$ and $L_{ij}=\kappa(y_i,y_j)$.

**Linear CKA** [25]:

$$
\operatorname{CKA}(K,L)
=
\frac{\operatorname{HSIC}(K,L)}
{\sqrt{\operatorname{HSIC}(K,K)\operatorname{HSIC}(L,L)}}.
$$

For linear kernels this simplifies to

$$
\operatorname{CKA}_{\text{lin}}(X,Y)
=
\frac{\|Y^\top X\|_F^2}
{\|X^\top X\|_F\,\|Y^\top Y\|_F}.
$$

**RBF CKA** uses

$$
K_{ij}=\exp\!\left(-\frac{\|x_i-x_j\|^2}{2\sigma^2}\right),
$$

and the same HSIC normalization. The bandwidth $\sigma$ is a modeling choice, not a neutral constant.

**Unbiased/debiased CKA** uses an unbiased HSIC estimator to remove finite-sample diagonal bias; debiased CKA is used, for example, in J-space comparisons [16]. It is important when $d$ is comparable to $n$.

**SVCCA/PWCCA** [26,27]: center/scale features, take SVD, keep top components (SVCCA), then compute canonical correlations between the subspaces. PWCCA weights canonical correlations by the projection of the representation onto the CCA directions, reducing noise sensitivity.

**Orthogonal Procrustes**:

$$
\min_{Q^\top Q=I}\|XQ-Y\|_F^2,
\qquad
Q^\star=UV^\top,\quad U\Sigma V^\top=\operatorname{SVD}(X^\top Y),
$$

for equal dimensions (rectangular/semi-orthogonal variants exist when $d_x\ne d_y$). Report the normalized residual and the fit/test split. This explicitly tests whether one representation is a rotation/reflection (+ translation/scale if you allow it) of another.

**Mutual $k$-NN** [1]:

$$
m_{k\mathrm{NN}}
=
\frac{1}{n}\sum_{i=1}^n
\frac{|N_k^X(i)\cap N_k^Y(i)|}{k},
$$

where $N_k^X(i)$ is the set of $k$ nearest neighbors of $i$ in $X$. It is local and rank-based (neighbor-set) rather than metric: it cares only about *who is near whom*, not how near.

**CKNNA** [1] is a CKA variant restricted to mutual nearest-neighbor pairs; as $k$ goes to the full sample size, it approaches CKA, and for small $k$ it approaches mutual $k$-NN. It interpolates local and global kernel alignment.

**$H_0$ skeleton overlap** [9] compares the edges of a minimum spanning tree of the distance matrices (the global relational skeleton), optionally with distance-aware variants. It is a global relational measure that does not require metric agreement.

**RSA** [35]: compute RDMs $D^X_{ij}=1-\operatorname{corr}(x_i,x_j)$ (or Euclidean/correlation distance), then correlate the upper triangles (Pearson or Spearman) across models. The condition-label permutation test is essential because RDM entries are not independent.

**Distance correlation and Mantel tests.** Distance correlation is a nonlinear dependence measure between two multivariate variables; it is zero iff the variables are independent. A Mantel test correlates two distance matrices and uses permutations of labels (or matrix rows/columns) for inference. These are useful exploratory tools but are not, by themselves, tests of a representation homomorphism: they can detect shared low-dimensional/categorical structure or shared noise, and high-dimensional bias/autocorrelation must be controlled.

### 5.2 Homomorphism vs mere similarity

Define a **representation homomorphism** for paired inputs $\phi$ as a map $T$ such that

$$
f_B(\phi(x)) \approx T f_A(x),
$$

with $T$ orthogonal (or a restricted linear map) and the approximation holding on held-out stimuli. Then pairwise similarities/distances are preserved:

$$
\langle f_A(x_i),f_A(x_j)\rangle
\approx
\langle f_B(\phi(x_i)),f_B(\phi(x_j))\rangle
$$

(up to scale). This is what the PRH’s “shared representation” should mean if it is to support translation, stitching, or steering.

Different metrics test different things:

- **CKA** measures similarity of kernel matrices. At the maximum, for a linear kernel and full-rank centered features, it implies orthogonal equivalence; in practice, high CKA is *kernel similarity*, not an explicit map.
- **Procrustes** explicitly finds the orthogonal map; a low held-out residual is a direct homomorphism test.
- **Mutual $k$-NN / CKNNA** tests local relational structure. Many non-isometric maps can preserve neighborhoods.
- **$H_0$ skeleton** tests global relational structure without distances. It is stronger than local $k$-NN but still not metric.
- **RSA** tests RDM similarity; a high correlation can be driven by a monotone relation or coarse category structure, not exact distances.
- **Stitching** tests functional sufficiency under a learned map; it can be satisfied by a map that is not an isometry.
- **J-space/Procrustes transfer** tests whether a rotation of output-sensitivity vectors causally controls held-out concepts; this is closer to a functional homomorphism.

**Rule of thumb.** If the claim is “the models share a representation,” require a held-out **Procrustes/linear-map** result plus a **functional transfer** result. If the claim is only “the models share coarse relational structure,” mutual $k$-NN/$H_0$ is appropriate. Do not let a CKA or $k$-NN score alone carry a strong PRH claim.

### 5.3 Confounds

| Confound | Affected metrics | Why it matters |
|---|---|---|
| Width $d$ vs sample size $n$ | CKA, RSA, kernel alignment, SVCCA/PWCCA | Interaction matrices have non-zero null baseline; wider models can look more aligned. Use unbiased/debiased estimators and permutation calibration [5]. |
| Depth / layer selection | Any metric aggregated by max/top-$k$ | Searching many layer pairs inflates scores under the null. Use maxT/aggregation-aware calibration or pre-register layers [5,10]. |
| RBF bandwidth $\sigma$ | RBF CKA, kernel methods | Score depends on $\sigma$ and feature scale. Report a sweep or median-heuristic, and standardize features [1,25]. |
| Anisotropy / shared mean direction | Cosine kernels, CKA, RSA | A dominant mean/output direction can create high similarity without content alignment. Center features, compare shuffled controls, inspect principal angles/PA gap [13]. |
| Shared language-model pathway | Layerwise CKA/SVCCA in MLLMs | Visual and text tokens can be pulled toward common output directions; noise visual tokens may still look aligned. Use noise/shuffled-image controls [13]. |
| Sample pairing | Mutual $k$-NN, RSA, CKA | One-to-one image–caption pairs favor alignment; non-bijective data lowers it. Report pairing regime and shared-information ceiling [11,15]. |
| $k$ / evaluation-set size | Mutual $k$-NN | Fixed $k$ becomes more local as $n$ grows; alignment can collapse or be non-comparable. Report $k(n)$ curves [11]. |
| Temperature / isotropy | Cosine similarity, contrastive features, RBF kernels | InfoNCE temperature changes alignment/uniformity and feature concentration [36]. Match or report temperature; do not compare unnormalized features. |
| Layer/pooling/prompt | All layerwise metrics | Different pooling (class token vs average) and prompts change alignment. Report exact choices and layer profiles [1,6]. |
| Leakage / double dipping | Procrustes, translators, probes | Fitting a map on evaluation stimuli inflates alignment. Use held-out stimuli/concepts and report test residual. |
| Capability / scale | All cross-model metrics | Alignment and performance both grow with scale; correlation is not causation. Use capacity-matched controls and partial correlations [5,15]. |
| Data preprocessing / tokenizer | All | Shared preprocessing and shared tokenizers can induce similarity. Compare against independent preprocessing and matched-marginal controls [19]. |

---

## 6. What would falsify PRH? Counterexamples and the “shared statistical model” question

### 6.1 Falsification is version-dependent

A useful way to organize the evidence is by hypothesis strength:

**Strong/global metric PRH.** After scale calibration, global metric geometry (CKA/Procrustes/RSA) increases with capability across modalities, holds for non-bijective data and fine-grained tasks, and predicts functional transfer.

- *Falsifiers:* global similarity disappears after width/depth calibration [5]; fine-grained alignment fails even with stronger models/richer captions [11]; distance agreement weakens while relational structure survives [9]; data-level misalignment persists [14]; aligned geometry does not transfer physical properties [12]; scalar alignment fails noise controls [13].
- *Current status:* **strongly challenged**. The original PRH’s own headline metric was local/ordinal, and the strongest global claims have not survived calibration.

**Weak/relational PRH.** Independently trained capable models converge on shared local and global relational structure (which stimuli are related/connected), even if metric geometry does not.

- *Evidence for:* Aristotelian local neighborhoods [5]; Structure over Geometry’s global relational skeleton [9]; chess [8]; world models [7]; J-space causal transfer [16]; brains [17,18].
- *Falsifier:* a controlled same-world setting where architectures/objectives differ but relational structure fails to converge. Chess is the best positive control; astronomy/mass spec show domain limits.
- *Current status:* **supported, with boundary conditions** (shared information, clean views, identifiable relations).

**Causal/functional PRH.** Shared geometry is usable: a rotation/linear map transfers control/behavior to held-out concepts.

- *Evidence for:* J-space rotation and steering [16]; chess stitching [8]; world-model stitching [7]; vec2vec/mini-vec2vec unpaired translation [22,23].
- *Falsifiers:* high geometric alignment with zero held-out transfer [12]; “separability is not alignability” [21].
- *Current status:* **mixed but the most promising version**—positive in controlled settings, not guaranteed in domain science.

**Theoretical PRH.** A proof that a given learning setup must converge.

- *EDLN:* true under entropic-SGD/linear/noise assumptions; most global minima are non-Platonic; six failure modes [2].
- *JEPA:* true under injective renderings/shared non-degenerate positives/spectral gap; same-state pairs make the uniqueness premise vacuous [3,4].
- *Current status:* **conditional, not general**. The assumptions are strong and often fail in real data.

### 6.2 The “statistical model of reality” question

Is convergence statistical co-adaptation, capacity, or genuine world structure? The literature supports a layered answer:

1. **Shared data/statistics.** The PMI derivation says contrastive learners recover pairwise co-occurrence statistics. That is a *statistical model*, but it is a pairwise similarity kernel, not necessarily a full generative world model. If observations are lossy, alignment is capped by shared information [1,15].
2. **Optimization/inductive bias.** EDLN shows that even when most global minima are non-Platonic, SGD’s entropic force can select a Platonic solution; weight decay/gradient flow/label transforms can break it [2]. So convergence is not just “capacity.”
3. **Objective/positive-pair design.** JEPA shows that shared positives and anti-collapse structure determine the solution; bad views spend dimensions on nuisance; next-token prediction is a bad-view JEPA [3]. The “world” that is recovered is the world *as carved by the objective’s positives*.
4. **Capacity/scale artifacts.** Wider/deeper models can score higher on similarity metrics even without more shared structure [5]. Shared language pathways can create weight-induced alignment [13]. Some of the apparent convergence is measurement/architecture.
5. **Data identifiability.** Controlled bilingual arithmetic shows that relational structure can make correspondences identifiable, but only when the relations rule out alternatives [20]. If the data do not identify a common structure, scale cannot fix it [14,21].
6. **Human-specific structure.** RAH argues that shared structure may reflect human-generated data, preprocessing, and categorization rather than mind-independent reality [19].

**Bottom line.** The evidence is most consistent with a **shared relational/statistical skeleton**, shaped by data overlap, objectives, and optimization, sometimes functionally transferable. It is not strong evidence for a unique, global, mind-independent “Platonic” metric geometry. The phrase “statistical model of reality” should be used with a modifier: *a shared statistical model of the task-relevant, observationally accessible structure*.

### 6.3 Counterexample/qualification table

| Claim | Key evidence | Verdict |
|---|---|---|
| Global CKA/global metric alignment rises with scale after proper calibration | Aristotelian [5]; Structure over Geometry [9]; Back into Plato’s Cave [11] | Not supported / substantially weaker |
| Local neighborhood alignment persists across modalities | Aristotelian [5]; original PRH [1]; Back into Plato’s Cave (coarse only) [11] | Supported as coarse/local structure |
| Global relational structure (MST/skeleton) converges | Structure over Geometry [9] | Supported after calibration |
| Fine-grained alignment emerges with stronger models/captions | Back into Plato’s Cave [11]; Closer Look (clean captions) [6] | Mixed; clean captions help coarse trend, fine-grained not established |
| Alignment implies shared physics/functional transfer | Astronomy [12]; mass spec [21] | False in important domain cases |
| Strong models converge in a controlled domain | Chess [8]; world models [7]; J-space [16] | Supported in controlled settings |
| Theoretical convergence is general | EDLN [2]; JEPA [3]; same-state correction [4] | Conditional on strong assumptions |
| Alignment is always beneficial | Data redundancy/uniqueness [15]; persistent misalignment [14] | False; depends on shared information and task |

---

## 7. Implications for a tool that trains small synthetic-world models and compares them to HF models

A synthetic-world tool has a major advantage over observational studies: **it knows the ground-truth latent state and the data-generating process**. It can therefore test not only model-to-model alignment but **model-to-world fidelity**. It also has a major risk: if the synthetic world is too simple, models may converge for trivial reasons (shared labels, shared preprocessing, low-dimensional bottlenecks), producing an artifactual “PRH.”

The following design is aimed at separating those possibilities.

### 7.1 Core experimental design

**1. Define a finite world with known $P(Z)$ and multiple observation maps.** Use discrete or low-dimensional continuous world states $z$ with factors (e.g., object identity, position, color, dynamics). Generate several modalities: images, symbolic/text descriptions, maybe audio or proprioception. Keep the observation maps known and allow them to be **lossy/non-bijective** in some conditions.

**2. Compute the ground-truth PMI kernel.** From the known co-occurrence distribution, compute

$$
K_{\mathrm{PMI}}(z_a,z_b)
=
\log\frac{P_{\mathrm{coor}}(z_a,z_b)}{P(z_a)P(z_b)}
$$

and, if needed, the observation-level kernel. This is the “platonic target” for that world. Compare each model’s kernel to $K_{\mathrm{PMI}}$ (calibrated CKA/Procrustes) as well as to other models. This is the cleanest way to ask “converging to what?”

**3. Train a grid of small models.** Vary:

- architecture: MLP, CNN, small Transformer;
- width and depth (at least 3 levels each);
- objective: contrastive/InfoNCE, masked prediction, next-token prediction, good-view JEPA, bad-view JEPA (crops/masks);
- data regime: perfect redundancy, partial redundancy, unique information, non-bijective captions/noise;
- seeds (≥3–5).

**4. Compare to HF models on the same stimuli.** Extract layerwise features from DINOv2/CLIP/LLaMA-family models on the same images/texts. Use the same prompts and stimuli for all models. Because tokenizers and architectures differ, compare at the level of **representational kernels** and **held-out Procrustes maps**, not coordinate identities.

### 7.2 Metric suite (use all four constructs)

For each model pair, report a **profile**, not a single number:

- **Global kernel similarity:** linear CKA, RBF CKA (with bandwidth sweep), unbiased/debiased CKA.
- **Isometry/homomorphism:** orthogonal Procrustes on held-out anchors; normalized residual; principal angles between subspaces.
- **Relational structure:** mutual $k$-NN for several $k$ (and $k$ as a fraction of $n$); CKNNA; $H_0$ skeleton/MST overlap; distance-aware variants.
- **Metric geometry:** RSA (Pearson/Spearman), distance correlation/Mantel as exploratory checks.
- **Functional:** linear probes for ground-truth factors; early-to-late stitching; cross-model linear/orthogonal translation; activation transfer/steering.
- **Causal output sensitivity (if feasible):** J-lens/J-space rotation and held-out concept transfer; at minimum, ablation/activation patching.

### 7.3 Null models and calibration

Use at least three null families:

1. **Sample-permutation null (finite-sample/width/depth).** Permute stimulus correspondence; recompute the metric; calibrate with the Aristotelian procedure [5]. Use $K\ge200$, report $p$ and calibrated effect size. For layer search, use the same permutation across all layers and calibrate the max (maxT) or use pre-registered layers.
2. **Matched-marginal / random-feature null.** Compare against random features with matched dimension/covariance, untrained models, and same-architecture different-seed models. This tests whether similarity is beyond shared marginal statistics/anisotropy.
3. **Independent-world / shuffled-semantics null.** Train on a synthetic world with the same marginal statistics but randomized relational structure; or evaluate on shuffled image–caption pairs/noise images. This tests whether alignment reflects shared world structure rather than shared preprocessing or shared language pathway.

Additional controls:

- **Width/depth matched pairs:** compare models at the same width/depth, or residualize alignment on width/depth/log-parameter count.
- **Capacity controls:** compare models at similar probe performance, not just similar size.
- **Same-modality ceiling:** compare cross-modal alignment to same-modal alignment; the gap is the modality gap [6].
- **Caption/view quality:** clean vs noisy captions; dense vs sparse descriptions; good views vs bad views [1,3,6,11].
- **Shared-backbone baseline:** for VLMs, compare to shuffled/noise visual tokens and to a language-only baseline [13].

### 7.4 Specific experiments that would be highly informative

**A. Good-view vs bad-view JEPA experiment.** Train two small encoders on the same synthetic world: one with positives drawn from *different observations of the same state* (good views), one with positives drawn from *two crops/corruptions of one observation* (bad views). Prediction: good-view encoders align up to rotation; bad-view encoders spend dimensions on nuisance and align worse. Measure scene-explained fraction and nuisance probes. This directly tests the JEPA theorem’s mechanism and the same-state correction [3,4].

**B. Redundancy/uniqueness sweep.** Vary the mutual information between modalities while holding task performance fixed. Prediction from [15]: perfect redundancy supports alignment; unique information lowers the alignment ceiling. Compute the information ceiling and plot alignment vs shared information. This prevents mislabeling a data-limited failure as a PRH counterexample.

**C. Ground-truth kernel experiment.** Compare model kernels to $K_{\mathrm{PMI}}$, not just to each other. If two models align with each other but not with the true world kernel, that is **co-adaptation**, not Platonic fidelity. This is the single most valuable experiment a synthetic-world tool can run.

**D. Held-out Procrustes/translation.** Fit an orthogonal map on a subset of concepts/states and evaluate on held-out concepts. Prediction for strong PRH: held-out transfer. Prediction for flexible similarity: train fit high, test low. Compare orthogonal Procrustes to ridge regression and to a flexible MLP; the gap measures how much of the alignment is a true rotation vs a learned correction.

**E. Causal transfer.** For small models, stitch early layers into late layers of another model and measure task performance; probe ground-truth factors after stitching. For HF models, use J-space steering or activation transfer on held-out concepts if the architecture permits. If geometric alignment is high but causal transfer is zero, the strong PRH is not supported.

**F. Layer/dimension profile.** Do not report only the best layer. Plot CKA/Procrustes/mutual $k$-NN vs relative depth for all layer pairs. Use maxT calibration for any max. Check whether alignment is a mid-layer phenomenon (common in brain-model work [18]) or a late-layer phenomenon.

**G. Anisotropy/PA-gap control.** Center features; compare cosine kernels to shuffled controls; compute the principal-angle spectrum and PA gap. If a single leading direction dominates, the scalar alignment may be “weight-induced” rather than content-driven [13].

### 7.5 Pitfalls to avoid

1. **Do not use raw CKA across widths without calibration.** High-dimensional random features can look similar. Use unbiased/debiased CKA, permutation nulls, and width-matched baselines.
2. **Do not take a maximum over layers without correction.** Max over many pairs inflates similarity. Pre-register layers or use maxT.
3. **Do not fix $k$ while changing $n$.** Report $k$ as a fraction and plot the $k$ curve; fixed $k$ can manufacture a scale collapse [11].
4. **Do not treat one-to-one paired data as neutral.** Paired captions make alignment easier; non-bijective data is the harder test [11,15].
5. **Do not compare unnormalized features or temperatures.** Center, standardize, and report normalization/temperature [36].
6. **Do not fit translators/probes on evaluation stimuli.** Use held-out concepts/states; report test residual.
7. **Do not ignore shared backbones/tokenizers/preprocessing.** Use shuffled/noise controls and shared-backbone baselines [13,19].
8. **Do not infer “shared world model” from shared coarse structure.** Separate relational structure from metric geometry from causal transfer [9,10].
9. **Do not treat a null permutation p-value as proof of Platonic structure.** It only rejects independence; a matched-marginal/independent-world null is needed to test shared structure beyond marginal statistics.
10. **Do not compare across capabilities without capacity controls.** Alignment and performance both scale; use probe-performance matching or partial correlations [5,15].
11. **Do not ignore the theoretical boundary conditions.** If the synthetic world has same-state positives, non-injective views, or unique modality information, the JEPA/EDLN/PRH proofs do not apply [2,3,4].
12. **Do not report a single aggregate score.** Report a metric profile, per-layer heatmaps, uncertainty, and effect sizes.

### 7.6 A minimal “decision table” for the tool

| Pattern of results | Interpretation |
|---|---|
| CKA/Procrustes to $K_{\mathrm{PMI}}$ rises with capability after calibration; held-out Procrustes transfer works; stitching/probes transfer | Strong evidence for PRH in this world |
| CKA/Procrustes flat after calibration, but mutual $k$-NN/$H_0$ skeleton rises; distance-aware variants do not | Weak/relational PRH only |
| All metrics high for random features/noise/shuffled captions | Metric/architecture artifact; not evidence |
| Model–model alignment high but model–$K_{\mathrm{PMI}}$ alignment low | Co-adaptation, not fidelity to world structure |
| Alignment high only under perfect redundancy, collapses with unique information | Data-limited convergence; consistent with PRH boundary conditions |
| High geometry but zero causal/functional transfer | “Alignment” is epiphenomenal for the tested function; strong PRH unsupported |
| Good-view JEPA aligns; bad-view/NTP spends dimensions on nuisance | Objective/positive-pair mechanism; supports JEPA-style theory |

---

## 8. Conclusion

The 2023–2026 literature has moved from a broad, appealing hypothesis to a set of sharper, partly conflicting claims. The original PRH paper is best read as an argument for **coarse representational convergence driven by shared statistical structure**, supported by a local neighbor metric and a set of suggestive scaling trends. It is not a demonstration of global metric identity: its own cross-modal alignment tops out at 0.16, and its formal PMI argument assumes bijective observations.

The theoretical follow-ups make the conditions explicit. EDLN shows perfect alignment can be selected by SGD’s entropic force in a linear model—but most global minima are non-Platonic, and weight decay, gradient flow, label transforms, data heterogeneity, and edge-of-stability effects break it [2]. The JEPA theorem shows alignment up to rotation under shared non-degenerate positives and a spectral gap—but same-state pairs make the uniqueness premise vacuous, and bad views spend dimensions on nuisance [3,4]. The empirical follow-ups show that after width/depth calibration, **global spectral similarity largely disappears while relational structure survives** [5,9]; that fine-grained alignment is not established and the original metric is coarse [11]; that alignment depends on redundant vs unique information [15]; that shared language pathways and anisotropy can create an “alignment illusion” [13]; and that aligned geometry does not guarantee shared physics [12] or alignability [14,21]. At the same time, controlled domains provide genuine positive evidence: chess models with different architectures/objectives converge and stitch [8]; world models with shared predictive objectives converge [7]; J-space rotations causally transfer across modalities [16]; and brains show shared geometry under orthogonal rotations [17].

The most defensible current position is therefore a **layered one**: shared relational/statistical structure is real and often transferable; global metric convergence is not established and is likely too strong; theoretical convergence is conditional on strong assumptions; and “Platonic” should be treated as a research hypothesis about a family of convergence phenomena, not a settled fact about a unique world model.

For a synthetic-world tool, this is good news: the disagreements in the literature are exactly the experiments a controlled world can adjudicate. The tool should measure **model-to-world fidelity**, not only model-to-model similarity; use **calibrated, multi-metric profiles**; include **matched-marginal and independent-world nulls**; and require **held-out causal/functional transfer** before claiming a strong Platonic representation.

---

## References

[1] M. Huh, B. Cheung, T. Wang, P. Isola. “The Platonic Representation Hypothesis.” arXiv:2405.07987v5, 2024. https://arxiv.org/abs/2405.07987. Code: https://github.com/minyoungg/platonic-rep. Project: https://phillipi.github.io/prh/.

[2] L. Ziyin, I. Chuang. “Proof of a perfect platonic representation hypothesis.” arXiv:2507.01098, 2025. https://arxiv.org/abs/2507.01098.

[3] R. Balestriero, Y. LeCun. “Proving and Improving the Platonic Representation Hypothesis with JEPAs.” arXiv:2610.39302, 2026. https://arxiv.org/abs/2610.39302.

[4] X. Li. “Same-State Pairs Make One JEPA Proof of the Platonic Representation Hypothesis Vacuous: A Correction and a Gauge Ledger.” arXiv:2611.16182, 2026. https://arxiv.org/abs/2611.16182.

[5] F. Gröger, S. Wen, M. Brbić. “Revisiting the Platonic Representation Hypothesis: An Aristotelian View.” arXiv:2602.14486, 2026. https://arxiv.org/abs/2602.14486.

[6] J. Herbst, S. Roschmann, Q. Bouniot, Z. Akata. “Where Does Alignment Emerge and What Does It Mean? A Closer Look at the Platonic Representation Hypothesis.” arXiv:2611.12869, 2026. https://arxiv.org/abs/2611.12869.

[7] W. Li, C. Ma, H. Xiong, Y.-C. Chen, L. Zhang. “Platonic Representation Hypothesis on World Models.” arXiv:2608.23720, 2026. https://arxiv.org/abs/2608.23720.

[8] D. Litman, T. J. Sejnowski. “All Strong Chess AIs Are Alike: Evidence for the Platonic Representation Hypothesis.” arXiv:2612.09309, 2026. https://arxiv.org/abs/2612.09309.

[9] J. You, M. Jang, S. Mo, J.-H. Jung. “What Converges in the Platonic Representation Hypothesis? Structure over Geometry.” arXiv:2609.27252, 2026. https://arxiv.org/abs/2609.27252.

[10] D. Shi, A. Han, X. Li, L. Thompson, J. M. Hernández-Lobato. “From Plato to Aristotle: Toward a General Theory of Representation Hypotheses.” arXiv:2610.20286, 2026. https://arxiv.org/abs/2610.20286.

[11] A. S. Koepke, D. Zverev, S. Ginosar, A. A. Efros. “Back into Plato’s Cave: Examining Cross-modal Representational Convergence at Scale.” arXiv:2604.18572, 2026. https://arxiv.org/abs/2604.18572.

[12] K. Duraphe, A. Kannappan, D. L. Chan, O. Famutimi, Y. S. Ejjagiri, M. J. Smith, J. F. Wu. “Shared Geometry Is Not Shared Physics: A Layerwise Test of the Platonic Representation Hypothesis in Astronomy.” arXiv:2610.04130, 2026. https://arxiv.org/abs/2610.04130.

[13] H.-H. Wang, Y. Wang, H. Ding. “The Alignment Illusion in Multimodal Large Language Models.” arXiv:2609.30210, 2026. https://arxiv.org/abs/2609.30210.

[14] Y. Gideoni, Y. Gelberg, T. G. J. Rudner, Y. Gal. “Persistent Representational Misalignment Induces Vision-Language Model Failures.” arXiv:2610.25252, 2026. https://arxiv.org/abs/2610.25252.

[15] M. Tjandrasuwita, C. Ekbote, L. Ziyin, P. P. Liang. “Understanding the Emergence of Multimodal Representation Alignment.” arXiv:2502.16282, 2025. https://arxiv.org/abs/2502.16282.

[16] R. Murphy, G. Brostow. “The Platonic Representation Hypothesis in Jacobian-Space: Language and Vision Models Agree Approximately Up to a Rotation.” arXiv:2611.33304, 2026. https://arxiv.org/abs/2611.33304.

[17] P. Marcos-Manchón, R. Jha, L. Fuentemilla. “Platonic Representations in the Human Brain: Unsupervised Recovery of Universal Geometry.” arXiv:2605.20496, 2026. https://arxiv.org/abs/2605.20496.

[18] Á. López-Cardona, S. Idesis, M. Masias-Bruns, S. Abadal, I. Arapakis. “Brain-Language Model Alignment: Insights into the Platonic Hypothesis and Intermediate-Layer Advantage.” arXiv:2510.17833, 2025. https://arxiv.org/abs/2510.17833.

[19] A. Ramidi, K. Scharp. “The Representational Alignment Hypothesis: Evidence for and Consequences of Invariant Semantic Structure Across Embedding Modalities.” arXiv:2602.16584, 2026. https://arxiv.org/abs/2602.16584.

[20] F. Riemenschneider, A. Frank. “Leaving the Cave by Breaking the Symmetry: Identifiable Structure Can Enable Cross-Lingual Generalization.” arXiv:2610.38509, 2026. https://arxiv.org/abs/2610.38509.

[21] K. Musielinski, F. C.-E. Teh, T. Koyama, A. Dubrawski. “Separability Is Not Alignability: Representations for Spectrum-to-Molecule Retrieval.” arXiv:2610.37979, 2026. https://arxiv.org/abs/2610.37979.

[22] R. Jha, C. Zhang, V. Shmatikov, J. X. Morris. “Harnessing the Universal Geometry of Embeddings.” arXiv:2505.12540, 2025. https://arxiv.org/abs/2505.12540.

[23] G. Dar. “mini-vec2vec: Scaling Universal Geometry Alignment with Linear Transformations.” arXiv:2510.02348, 2025. https://arxiv.org/abs/2510.02348.

[24] L. Moschella, V. Maiorca, M. Fumero, A. Norelli, F. Locatello, E. Rodolà. “Relative representations enable zero-shot latent space communication.” arXiv:2209.15430, 2023. https://arxiv.org/abs/2209.15430.

[25] S. Kornblith, M. Norouzi, H. Lee, G. Hinton. “Similarity of Neural Network Representations Revisited.” arXiv:1905.00414, 2019. https://arxiv.org/abs/1905.00414.

[26] M. Raghu, J. Gilmer, J. Yosinski, J. Sohl-Dickstein. “SVCCA: Singular Vector Canonical Correlation Analysis for Deep Learning Dynamics and Interpretability.” arXiv:1706.05806, 2017. https://arxiv.org/abs/1706.05806.

[27] A. S. Morcos, M. Raghu, S. Bengio. “Insights on representational similarity in neural networks with canonical correlation.” arXiv:1806.05759, 2018. https://arxiv.org/abs/1806.05759.

[28] K. Lenc, A. Vedaldi. “Understanding Image Representations by Measuring Their Equivariance and Equivalence.” CVPR 2015, pp. 991–999. https://openaccess.thecvf.com/content_cvpr_2015/html/Lenc_Understanding_Image_Representations_2015_CVPR_paper.html.

[29] Y. Bansal, P. Nakkiran, B. Barak. “Revisiting Model Stitching to Compare Neural Representations.” NeurIPS 2021. https://proceedings.neurips.cc/paper_files/paper/2021/hash/01ded4259d101feb739b06c399e9cd9c-Abstract.html.

[30] Y. Li, J. Yosinski, J. Clune, H. Lipson, J. Hopcroft. “Convergent Learning: Do different neural networks learn the same representations?” arXiv:1511.07543, 2016. https://arxiv.org/abs/1511.07543.

[31] P. Nakkiran, B. Neyshabur, H. Sedghi. “The Deep Bootstrap Framework: Good Online Learners are Good Offline Generalizers.” arXiv:2010.08127, 2021. https://arxiv.org/abs/2010.08127.

[32] K. Hornik, M. Stinchcombe, H. White. “Multilayer feedforward networks are universal approximators.” Neural Networks 2(5):359–366, 1989. https://doi.org/10.1016/0893-6080(89)90020-8.

[33] J. Frankle, G. K. Dziugaite, D. M. Roy, M. Carbin. “Linear Mode Connectivity and the Lottery Ticket Hypothesis.” arXiv:1912.05671, 2020. https://arxiv.org/abs/1912.05671.

[34] S. K. Ainsworth, J. Hayase, S. Srinivasa. “Git Re-Basin: Merging Models modulo Permutation Symmetries.” arXiv:2209.04836, 2023. https://arxiv.org/abs/2209.04836.

[35] N. Kriegeskorte, M. Mur, P. Bandettini. “Representational similarity analysis – connecting the branches of systems neuroscience.” Frontiers in Systems Neuroscience 2:4, 2008. https://doi.org/10.3389/neuro.06.004.2008.

[36] T. Wang, P. Isola. “Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere.” arXiv:2005.10242, 2020. https://arxiv.org/abs/2005.10242.
