# Persistent Homology and Topological Data Analysis for Neural Network Representations and LLM Latent Spaces

*Research review, Part 1 of 2. Compiled 2026-12-20. All arXiv IDs, titles, dates, and DOIs below were checked against arXiv abstract/API records, Crossref, and/or publisher metadata; the withdrawn paper arXiv:2604.16502 is explicitly flagged. Software versions were probed on PyPI on 2026-12-20.*

## 0. Scope, verification, and how to read this report

This report covers TDA/persistent homology (PH) applied to (i) neural-network representations, decision boundaries, loss landscapes, and weights, and (ii) LLM hidden states, token embeddings, attention, and reasoning traces. It is written for an implementer building a CPU-friendly analysis GUI. Section 1 supplies the minimum mathematics and warns where the mathematics is fragile. Section 2 reviews foundational neural-network TDA. Section 3 reviews LLM-specific work, especially 2024–2026. Section 4 gives a practical pipeline and statistical protocol. Section 5 compares tooling. Section 6 specifies a concrete GUI design, synthetic tests, defaults, and caveats.

A note on two requested items that did not verify cleanly:

- **Naitzat–Zhitnikov–Lim** is arXiv:2004.06093, “Topology of deep neural networks” (submitted 2020-04-13), JMLR 21(184):1–40, 2020 [16]. (arXiv:2004.04283 is an unrelated algebraic-geometry paper.)
- I could not verify an arXiv/DOI record for a paper exactly titled “Topological Data Analysis of Neural Network Loss Landscapes” or “Persistent homology of loss landscapes” by Ballester et al. Verified Ballester works are the TDA-for-neural-networks survey [24], the generalization-gap paper [23], and the 2026 book [25]. The closest verified loss-landscape TDA paper is Horoi et al. (2022) [21]; Wheeler et al. (2021) [22] study “activation landscapes.” I flag this instead of fabricating a citation.
- arXiv:2604.16502 (“Topology-Aware Layer Pruning for Large Vision-Language Models”) was **withdrawn by the authors**; its arXiv comment states that it reproduced the methodology of Gardinazzi et al. (arXiv:2410.11042) without citation and used the associated repository’s code/data without disclosure. It should not be used as independent evidence; cite Gardinazzi et al. [32] instead.

## 1. Mathematical background for implementers

### 1.1 Simplicial complexes and filtrations

Let \(X=\{x_1,\dots,x_n\}\subset\mathbb{R}^D\) be a point cloud with a metric \(d\). A **simplicial complex** \(K\) is a set of finite subsets (simplices) closed under taking subsets. Three constructions dominate practice:

- **Vietoris–Rips (VR)** at scale \(\varepsilon\ge 0\):
  \[
  \mathrm{VR}_\varepsilon(X)=\{\sigma\subseteq X:\ d(x,y)\le \varepsilon\ \forall x,y\in\sigma\},
  \]
  i.e., a simplex is present when its diameter \(\le\varepsilon\). VR needs only a distance matrix and is Ripser’s default [50].
- **Čech** at scale \(\varepsilon\):
  \[
  \mathrm{\check C}_\varepsilon(X)=\{\sigma\subseteq X:\ \cap_{x\in\sigma} B(x,\varepsilon)\neq\varnothing\}.
  \]
  By the nerve theorem it is homotopy equivalent to \(\cup_x B(x,\varepsilon)\) under suitable conditions, and
  \(\mathrm{VR}_\varepsilon\subseteq \mathrm{\check C}_\varepsilon\subseteq \mathrm{VR}_{2\varepsilon}\), so the diagrams are interleaved within a factor of two [5,6]. It requires geometry unless the ambient dimension is known.
- **Alpha complex** \(X\subset\mathbb{R}^D\): the Delaunay triangulation restricted to a union of balls (nerve of balls intersected with Voronoi cells). Under general position \(\mathrm{Alpha}_\varepsilon\simeq \mathrm{\check C}_\varepsilon\) and is usually far smaller than VR in low-D; this is the main reason to use GUDHI [52] for planar/low-D data.

A **filtration** is a nested sequence \(K_{\varepsilon_1}\subseteq K_{\varepsilon_2}\subseteq\cdots\) (VR/Čech add simplices with \(\varepsilon\); cubical adds cells; lower-star adds vertices by scalar value). A **zigzag filtration** allows inclusions both ways,
\(K_0 \leftrightarrow K_1 \leftrightarrow \cdots \leftrightarrow K_L\), and is natural for tracking representations across layers (Section 3, [32,45]).

### 1.2 Homology, barcodes, and diagrams

Apply simplicial homology with coefficients in a field (usually \(\mathbb{Z}/2\)) to each complex: \(H_k(K)\) is a vector space whose rank is the \(k\)-th **Betti number** \(\beta_k(K)=\dim H_k(K)\). For \(k=0\), \(\beta_0\) counts connected components; for \(k=1\), independent loops (“holes”); for \(k=2\), enclosed cavities. The persistent homology of a filtration is a **persistence module**, which over a field decomposes into interval modules [1,2,3,5]. Its multiset of intervals is the **barcode**; plotting each interval as a point \((b_i,d_i)\) gives the **persistence diagram** (PD). Degree-0 classes are born at \(0\); one bar per final connected component has \(d_i=\infty\). Finite bars with death \(d_i\) and birth \(b_i\) have **persistence** (lifetime) \(\ell_i=d_i-b_i\). Points near the diagonal are short-lived; the standard heuristic calls these “topological noise,” while long bars are treated as signal, but this is a statistical judgment (Section 1.3), not a theorem about “real” structure.

Key summaries:

- **Betti curve**: \(\beta_k(\varepsilon)=\#\{i: b_i\le \varepsilon < d_i\}\), a step function counting active bars.
- **Total persistence** (finite bars): \(TP_k=\sum_i (d_i-b_i)\), optionally truncated at \(\varepsilon_{\max}\) or a persistence threshold.
- **Persistence entropy** [14]: with \(p_i=(d_i-b_i)/\sum_j(d_j-b_j)\) over finite bars,
  \(E_k=-\sum_i p_i\log p_i\), \(E_k^{\mathrm{norm}}=E_k/\log N_k\) (\(N_k\) finite bars). High entropy = lifetimes spread across many bars; low = concentrated in a few.
- **Max H1 persistence**, **H1 bar count**: sensitive to sample size and threshold (Section 1.5).
- **Persistence landscape** [8] and vectorizations [15] turn diagrams into functions/vectors. The 41-D “barcode summary” of [33,34] is a hand-crafted vector of counts, moments, quantiles, scale-invariant birth/death ratios, total persistence, and entropy.

### 1.3 Distances between diagrams and stability

For two persistence diagrams \(D,D'\), include the diagonal \(\Delta=\{(t,t)\}\) with infinite multiplicity. Let \(\mathcal{M}\) range over all bijections (matchings) between \(D\cup\Delta\) and \(D'\cup\Delta\). The **bottleneck distance** is
\[
d_B(D,D')=\inf_{\mathcal M}\ \sup_{(b,d)\in D}\ \|(b,d)-\mathcal M(b,d)\|_\infty ,
\]
and the \(p\)-**Wasserstein distance** is
\[
d_{W,p}(D,D')=\left(\inf_{\mathcal M}\sum_{(b,d)\in D}\|(b,d)-\mathcal M(b,d)\|_\infty^p\right)^{1/p}.
\]
The **stability theorem** of Cohen-Steiner, Edelsbrunner, and Harer [4] states, for tame functions \(f,g:X\to\mathbb{R}\) with sublevel-set persistence,
\[
d_B(D(f),D(g))\le \|f-g\|_\infty.
\]
Geometric filtrations have analogous bounds up to constants via interleaving; the book of Chazal et al. [5] develops **interleaving distance** for persistence modules and shows it equals bottleneck distance in the pointwise-finite-dimensional case. This is why PH is called stable to bounded perturbations of the input function/point cloud. It does *not* mean robust to outliers or to changing the metric or sample: a single far outlier can change the empirical distance function drastically; Chazal et al. [11] show the empirical distance function is “highly non-robust to noise and outliers. Even one outlier is deadly,” and propose distance-to-a-measure (DTM) and kernel-distance filtrations as robust alternatives. Fasy et al. [10] give confidence sets to separate signal from “topological noise” using bottleneck bootstrap; these are useful for GUI bands but require care with dependent samples.

Wasserstein is more sensitive to short bars than bottleneck and can blow up when diagram sizes differ unless truncated/handled carefully. In practice use bottleneck or \(W_1/W_2\) with fixed truncation and report pair counts (`persim` [51]).

### 1.4 Subsampling, finite samples, and landmarks

Finite-sample diagrams are random. Chazal et al. [9] give convergence rates; Fasy et al. [10] give confidence sets. Subsampling is used for (i) **computation** (VR H1 needs edges/triangles) and (ii) **statistics** (variability across prompts/subsamples). Random subsamples of size \(m\ll n\) approximate the full-cloud diagram; **landmarks** (greedy farthest-point/k-center) try to preserve global geometry with fewer points but can create/erase loops if too few. Report \(m\), repeats \(B\), and the stability of H1 counts/max persistence, not one diagram.

Empirical choices: Malhotra [34] \(B=64\), \(m=160\) from \(n=250\); Fay [33] \(K=64\) of \(k=4096\) activations per condition/layer; Gardinazzi [32] subsets 100–1000 prompts, main 500; Tang [39] \(p\approx113\)–197 token-embedding rows. These are not comparable: the right \(n\) depends on intrinsic dimension, noise, and scale window.

### 1.5 Why H0 is single-linkage clustering, what H1 means, and when it is noise

**H0.** Components are born at \(\varepsilon=0\) and merge when an edge appears; merge times are exactly MST edge weights (single-linkage dendrogram). Finite H0 bars are MST edge lengths, so H0 persistence = single-linkage clustering/merge tree [2,3,7]. For a GUI: H0 always has \(n-1\) finite bars, so “number of H0 bars” is \(n-\)components, not a complexity score; H0 death statistics are cluster-separation measures; H0 is much more stable than H1 because it needs only an MST. Pan [35] and Erol [37] use exactly this 0D structure.

**H1.** A 1-cycle is a loop not filled by a 2-simplex. In VR an edge \((i,j)\) appears at \(d_{ij}\), a triangle at \(\max(d_{ij},d_{ik},d_{jk})\); a loop is born at its last edge and dies when triangles fill it. Short-lived H1 bars near the diagonal are finite-sample “topological noise”; long-lived bars may be real cyclic organization or artifacts of density/sampling/metric/distance concentration. Gardinazzi et al. [32] define topological noise as features dying at the scale they form and warn that in zigzag persistence lifetimes mean rearrangement vs retention across layers.

**When does VR H1 approximate a manifold’s topology?** If \(X\) is sampled sufficiently densely from a compact manifold \(M\) with positive reach (or bounded curvature/feature size), then for a range of scales the union of balls/Čech complex (and under denser conditions VR) recovers the homotopy type of \(M\); Niyogi, Smale, and Weinberger [12] give sample-complexity guarantees, and Chazal and Michel [6] review the practical conditions. The required sample size grows with intrinsic dimension, volume, and inverse reach; it is not guaranteed by “\(n=100\) in 768 dimensions.” Conversely, VR H1 is **noise** when (i) sampling is too sparse relative to the feature size, (ii) noise moves points off the manifold, (iii) the scale window is too narrow because pairwise distances concentrate, or (iv) the complex is built in a high-dimensional ambient space where all distances are similar so loops either never form or fill immediately. A practical symptom is a barcode with many short bars and no gap between “signal” and “noise”; a permutation/Gaussian null (Section 4) is then essential.

**Distance concentration.** Beyer et al. [13] show that for i.i.d. high-dimensional coordinates under \(L_p\) norms, the relative contrast between nearest and farthest distances tends to zero as dimension grows; nearest-neighbor structure becomes less meaningful. LLM activations are not i.i.d. coordinates (they are correlated and reside near a lower-dimensional manifold/anisotropic subspace), but raw Euclidean distances in \(D=768\)–\(4096\) are still dominated by norm and anisotropy. This motivates centering, L2-normalization/cosine, PCA or whitening *as sensitivity checks*, and scale-invariant barcode summaries. It also means absolute VR thresholds (e.g., \(\varepsilon=0.5\)) are not comparable across layers/models; use quantiles of the pairwise distance distribution or normalize to the observed diameter.

### 1.6 Coefficients, thresholds, and implementation notes

- \(\mathbb{Z}/2\) (`coeff=2`) is the default; torsion is rarely the question for activation clouds. \(\mathbb{Z}/p\) is available but slower.
- `maxdim=1` is the GUI default; H2 needs tetrahedra and is much more expensive (only small synthetic tests/torus/low-D).
- `thresh` caps the filtration scale. Ripser defaults to the maximum finite pairwise distance (complete H0). Capping truncates H0 and can remove long H1 bars; if used, apply a consistent relative rule (e.g., 90th percentile of pairwise distances).
- Build the complex with the **same** metric; L2-normalize then Euclidean is equivalent (on unit vectors \(\|u-v\|^2=2(1-u\cdot v)\)) to cosine and safer than feeding non-metric \(1-\cos\) to a metric-assuming algorithm.
- A diagram is not a fixed-length vector; probe/classify on documented summaries. The 41-D summary of [33,34] is one choice; [15] catalogs alternatives.

## 2. Foundational TDA of neural networks

### 2.1 Naitzat, Zhitnikov, Lim: topology changes with depth (arXiv:2004.06093)

The central claim of [16] is that a well-trained binary classifier changes the **topology** of its class data: for \(M=M_a\cup M_b\subset\mathbb{R}^d\), PH of real/simulated point clouds shows Betti numbers of both class components drop dramatically with depth, “nearly always” reaching \(\beta_k(f(M_i))=0\) for \(k\ge1\) and \(\beta_0(f(M_i))=1\). They call this a **simplicity bias**: final class representations are connected blobs with no holes. Betti reduction is faster for ReLU than \(\tanh\): ReLU maps are non-homeomorphic and can change topology, whereas \(\tanh\) is a homeomorphism (changes are mainly geometric/scale). Shallow nets change geometry mostly and topology only in last layers; deep nets spread topological change across layers.

Caveats: finite-sample Betti estimates mean “no persistent features above resolution,” not proof of contractibility; binary setting, trained nets, no causality; limited architectures/datasets. Still the canonical “Betti decay with depth”/simplicity-bias reference.

### 2.2 Topological complexity of ReLU functions (arXiv:2204.06062)

Grigsby, Lindsey, and Masden [17] study fully connected feedforward ReLU networks \(F:\mathbb{R}^n\to\mathbb{R}\). They apply a generalized piecewise-linear (PL) Morse theory (Grunert–Kühnel–Rote) to define local and global topological complexity measures of the function itself (not of activation point clouds). They construct a canonical polytopal complex \(K(F)\) and a deformation retract of the domain onto \(K(F)\), giving a compact combinatorial model, and show that local complexity can be arbitrarily high. This is the theoretical counterpart to empirical Betti-decay studies: it quantifies how complex a ReLU network’s decision/level-set geometry can be as a function of architecture. It is not a pipeline for layerwise activation PH, but it is useful for justifying “topological complexity” language and for understanding what a ReLU network can represent.

### 2.3 Loss landscapes and activation landscapes

- **Horoi et al. (2022)** [21] is the verified paper closest to “TDA of loss landscapes”: it explores geometry/topology of neural-network loss landscapes with TDA summaries. Metadata verified via Crossref; I could not access the full text, so I do not invent experimental details.
- **Wheeler, Bouza, Bubenik (2021)** [22] use persistence landscapes from layerwise activation diagrams as a summary of network performance/training, an early precursor of the 41-D summaries used in LLM work.
- **Ballester et al.** [23] predict the generalization gap with TDA; [24] is a comprehensive survey (Mapper, PH, generalization, expressivity, adversarial detection, model selection); [25] is a 2026 book with a chapter on training dynamics and loss functions. The exact phrase “Topological Data Analysis of Neural Network Loss Landscapes” did not verify as a separate paper.

### 2.4 Decision boundaries

Ramamurthy, Varshney, and Mody [19] construct the **labeled Čech complex**, the **labeled Vietoris–Rips complex**, and the **locally scaled labeled Vietoris–Rips complex** to infer the persistent homology of decision boundaries from labeled samples. They provide theoretical conditions for recovering the homology of a decision boundary and use the resulting summaries to quantify deep-network complexity and to match datasets to pretrained models (model selection). Practical takeaway: if the scientific question is “what is the shape of the classifier’s decision boundary?”, one should build a labeled/off-diagonal filtration rather than PH of a single class’s activation cloud; the two are different objects.

### 2.5 Weights, architectures, autoencoders, and similarity

- **Neural persistence** [18] defines a topological complexity measure on weighted stratified graphs derived from network weights, and shows it responds to dropout/batch normalization and can serve as a training stopping criterion. This is a weight-space/topological-complexity measure, not an activation-PH measure; the survey [29] and the “caveats of neural persistence” literature note that such measures can correlate with simple variance/weight statistics, so controls are needed.
- **Topological autoencoders** [20] add a differentiable PH-based loss that compares topological signatures of input and latent space, encouraging the encoder to preserve multi-scale connectivity. This is one of the earliest “differentiable TDA” applications and illustrates that PH can be used as a regularizer, not only a post hoc diagnostic.
- **Pérez-Fernández et al.** (arXiv:2101.07752, verified) represent a neural network as an abstract simplicial complex and compare networks via PH fingerprints; I omit it from the numbered list only to keep the reference list focused, and mention it here as an adjacent “PH of architecture/weights” line.

### 2.6 Surveys and token/word embeddings before 2024

Surveys: [29] (topological ML), [24] (TDA for neural networks), [30] (TDA for DNN interpretation), [40] (TDA in NLP), [41] (2026 scoping review on TDA for explainable LLMs). Their taxonomies differ; do not treat a survey table as independent experimental evidence.

- **Michel et al. (2017)** [27] test PH-based representations of static word embeddings for document classification; early “topology of token embeddings,” but not contextual.
- **TopoBERT (Rathore et al., 2023)** [28] uses Mapper graphs of fine-tuned word representations to study fine-tuning; closest verified “Mapper + language model” antecedent. Mapper gives a hyperparameter-sensitive graph of clusters, not a barcode.
- **Balderas et al. (2023/2025)** [26] use PH of neuron outputs to score neuron importance for BERT compression (“OBCE”), reporting BERT Base to 58.47% and BERT Large to 52.3% of original parameters on GLUE. PH-for-pruning on an encoder, not generative latent dynamics.
- **Transformer-layer topology** is covered by Fitz [31] and Gardinazzi [32] in Section 3.

## 3. TDA of LLM representations, 2024–2026

### 3.1 At-a-glance map

| Work | Models / data | Cloud / metric | PH setup | Headline |
|---|---|---|---|---|
| Fitz 2024 [31] | GPT/Pythia, LLaMA, LSTM; natural vs synthetic sentences | per-sentence token states; VR | PH, Mapper, sliding window; perforation | LSTM hidden states gain topology; Transformer hidden states stay low/ball-like |
| Gardinazzi 2024/25 [32] | Llama2-7B, Llama3-8B, Mistral-7B, Pythia-6.9B; SST/Pile/math/code | last-token embeddings, 32 layers; kNN(k=10) fill-in | zigzag, maxdim 10, 500 prompts | four processing phases; layer pruning |
| Fay 2025/26 [33] | six LLMs 3.8B–70B; XPIA clean/poisoned; sandbagging | last-token hidden states; Euclidean; K=64×k=4096 | VR H0/H1, Ripser++; 41-D summaries; logistic/CCA/SHAP | adversarial “topological compression”; architecture-agnostic |
| Malhotra 2026 [34] | TinyLlama-1.1B, Gemma-3-1B, Phi-3-mini-3.8B, Mistral-7B | final token, 5 layers, n=250; Euclidean; B=64, m=160 | VR H0/H1, Ripser; 41-D; Wasserstein velocity; nulls | early topology shock; objective separation; initial-state sign flip |
| Pan 2026 [35] | Qwen2.5-7B, Llama-3-8B; UltraChat/HH-RLHF | mean-pooled prompt/gold cloud; Euclidean | 0D PH/MST; TTL/TPO | topology-regularized alignment improves RM/win-rate/IFEval |
| Zhang 2026 [36] | GPT-4o-mini, Qwen-Turbo, DeepSeek-V3; 8 datasets | reasoning steps; BERT+frozen 256-D projection; composite metric | VR H0/H1; six indicators; health bands | CoT deviates from healthy ToT/GoT/AoT topology; repair helps |
| Erol 2026 [37] | T5-Large, Llama-3.2-3B; CL benchmarks | attention-projection rows; cosine | 0D PD; sliced Wasserstein; freezing | topology-guided freezing beats full FT/LoRA on accuracy/cost |
| Zheng 2026 [38] | LVLMs | — | zigzag | **Withdrawn**; reproduces [32] without citation |
| Tang 2026 [39] | 2-layer Transformer/3-layer MLP; modular addition | embedding rows (p≈113–197) and hidden states; centered | VR H0/H1, Ripser | grokking = sharp rise in H1 max/total persistence |

### 3.2 Fitz, Romero, Schneider: “Hidden Holes” (arXiv:2406.05798)

**Data and pipeline.** GPT/Pythia, LLaMA, AWD-LSTM, and a GCN baseline; per-sentence token clouds (`tokens × state_dim × epochs`) from input embeddings, self-attention outputs, and recurrent states. They run (i) PH over Vietoris–Rips filtrations, (ii) Mapper-style simplicial mapping, and (iii) sliding-window embedding of token sequences. Visualization collapses dense ball-like clusters to centroids and uses PCA, with explicit warning that projection can mislead. **Perforation** is a scalar summary that weights higher-dimensional holes more and bijectively encodes the Betti sequence via prime factorization.

**Findings.** Token embeddings are ball-like. AWD-LSTM hidden states develop cavities as training proceeds, and perforation rises with training (suggested as a convergence/early-stopping diagnostic). Transformer block hidden states drop to low perforation (~≤2) and stay there, resembling embeddings rather than recurrent hidden states; the authors conclude Transformer representation manifolds are topologically simpler under this measure. Natural vs synthetic corpora differ in the recurrent models.

**Caveats.** Small/old models; per-sentence clouds (tens–hundreds of tokens); finite-sample Betti estimates; perforation compresses the whole sequence and is sampling-sensitive; PCA/collapse is visualization; the Transformer–LSTM contrast is descriptive. It is a useful counterpoint: “LLM topology” depends on architecture, layer, cloud definition, and measure.

### 3.3 Gardinazzi et al.: zigzag persistence across layers (arXiv:2410.11042)

**Method.** This paper introduces **zigzag persistence** across layers. For each prompt, the **last-token** representation at every normalization layer (33 snapshots for 32-layer models) forms a point cloud; each layer gets a kNN graph (\(k_{\mathrm{NN}}=10\)) with higher simplices filled when boundaries are complete. The zigzag filtration records feature births/deaths as layer-index pairs. They define **effective persistence images** (excluding intersection layers), **births’ relative frequency** (where holes appear), and **inter-layer persistence** (fraction of holes surviving from layer \(\ell_1\) to \(\ell_2\)).

**Data.** Llama2-7B, Llama3-8B, Mistral-7B, Pythia-6.9B; SST, Pile-10k, math, GitHub code. Datasets capped at 8,000 prompts; main analysis uses 500 prompts and subsets 100–1000; max homology dimension \(m=10\); ~2 hours for 10K points in \(d=4096\), \(k_{\mathrm{NN}}=10\) on an AMD EPYC 7H12.

**Findings.** Four phases of prompt processing: rapid rearrangement, stable long-lived relations, refinement/transition, final rearrangement. Descriptors are model/dataset-sensitive; token shuffling (preserving unigram frequencies) changes births/inter-layer persistence, supporting structure sensitivity. Zigzag-derived **layer pruning** gives accuracy comparable to prior methods on MMLU/HellaSwag/Winogrande.

**Caveats.** Last-token only; 500 prompts; kNN+fill-in is not standard VR and depends on \(k\); maxdim 10 is heavy; descriptors are novel; the four phases are descriptive and may depend on layer norm/model; pruning is a showcase, not mechanism; shuffling does not control all confounds (length, syntax). This is the main reference for **layer-coupled** TDA and the method reproduced by withdrawn [38].

### 3.4 Fay et al.: “The Shape of Adversarial Influence” (arXiv:2505.20435)

**Data.** Six instruction-tuned LLMs (Phi3-mini-4k 3.8B, Phi3-medium-128k 14B, Mistral-7B, LLaMA3-8B/70B, Mixtral-8x7B). Two attacks: **indirect prompt injection** (TaskTracker clean vs poisoned; >62k examples; retrieved data block injects secondary tasks from BeaverTails/HarmBench/JailbreakBench) and **sandbagging/backdoor fine-tuning** (Mistral-7B, LLaMA3-8B; 3,347 synthetic WMDP-style questions; LoRA; locked vs elicited password states).

**Pipeline.** Last-token hidden state per layer (\(D\approx4096\)); VR H0/H1 with GPU Ripser++. Global analysis: per layer \(K=64\) subsamples of \(k=4096\) clean and 64 of 4096 adversarial (Appendix F uses \(K=128\)); 41-D **barcode summary** (counts, means/quantiles/max of births/deaths/persistences, scale-invariant birth/death ratios, total persistence, entropy for H0 and H1); prune features correlated >0.5; PCA/CCA, logistic regression, SHAP; baselines LDA, linear SVM, logistic regression raw and with a sparse-autoencoder 128-D bottleneck. Layers 1, 8, 16, 24, 32. Local analysis: layer-pair **neuron cloud** \(\{(v_i^\ell,v_i^{\ell'})\}_{i=1}^D\); \(n=1000\) clean/1000 adversarial; local dispersion ratio (k=30), cosine distances of difference representations, bootstrap + Welch tests, FDR.

**Findings.** (1) **Topological compression** under adversarial inputs: fewer 1-bars, later births/deaths, fewer but more dominant long-lived features, lower H1 entropy; clean data has more compact small-scale cycles. (2) Architecture-agnostic across 3.8B–70B, early-layer, layer-discriminative. (3) Mean 0-bar death and number of 1-bars are top features (CCA/SHAP); 0-bar deaths and 1-bar births are theoretically linked, so H0/H1 not independent. (4) PH summaries reach perfect accuracy/AUC on clean-vs-poisoned (70/30) and beat baselines especially in early layers, but linear methods also reach ~1.0; value is interpretability, not superior detection. (5) Local layer-pair analysis shows an information-flow phase shift; poisoned clouds more dispersed mid-layer, with 70B an exception. (6) Includes adaptive-attack and random-permutation checks.

**Caveats.** Overlapping subsamples; 41-D compression; last-token only; specific attacks/models; main metric Euclidean/raw (cosine only for difference representations); clean-vs-poisoned paired setting; high accuracy also from linear baselines; expensive (4×A100; ~2.1 GB, ~37 s per 4096-point barcode; ~50 min per 5-layer model suite). Still the strongest large-scale existence proof for an adversarial topological signature.

### 3.5 Malhotra et al.: tracking representation dynamics during alignment (arXiv:2606.19542)

**Data and pipeline.** TinyLlama-1.1B, Gemma-3-1B, Phi-3-mini-3.8B, Mistral-7B; three alignment objectives (helpful/harmless/mixed) on HH-RLHF; 250 helpful + 250 harmless + 250 benign prompts (750 total); clouds of \(n=250\) per condition/layer. Final-token hidden states at five evenly spaced layers; **Euclidean** VR H0/H1 with Ripser; \(B=64\) overlapping subsamples of size \(m=160\); same 41-D summary as [33]. Consecutive-checkpoint order-2 Wasserstein distance (`persim`) = “topological velocity”; within-model feature standardization; energy distance; Hedges’ \(g\)/Cliff’s \(\delta\) + bootstrap CIs; trajectory permutation tests (≥2000). Dense checkpoints every 5 steps to 50; three seeds for three models.

**Controls.** Checkpoint-order permutation null (1000 shuffles), isotropic Gaussian clouds matched in dimension/sample size (not covariance), geometric baselines (centroid drift, total variance, mean pairwise distance), token-pooling (last 16 tokens), and **cell-level** inference (model × objective × condition × layer × checkpoint) rather than subsample-level pseudoreplication; Holm only for exploratory comparisons. Computed on one Apple M3 Max (64 GB).

**Findings.** (1) Majority of topological reorganization occurs earliest; dense checkpoints show a transient rise–peak–decay in H1 Wasserstein velocity; early concentration beats checkpoint-order null in 11/12 model–objective cells (failure: Gemma-3-1B helpful). (2) Objectives are distinguishable in a few H1-persistence features (Hedges’ \(|g|\approx1\)–2), but displacement directions are aligned (median cosine 0.79–0.94): separation is mainly magnitude along a shared axis. (3) Sign depends on initial state: base models reduce H0 persistence entropy (harmless strongest); instruction-tuned Phi-3 increases it. (4) Pretrained vs instruction-tuned models evolve differently. (5) Topology does not lag behavioral velocity; a 41-D probe becomes run-discriminative by step ~50–100 where refusal is flat (“hidden progress”). (6) Pooling last 16 tokens collapses objective separation (Phi-3 12/30→0/30; Mistral 10/30→1/30), locating signal at the decision token.

**Limitations.** Final-token only; 250 prompts; overlapping subsamples; absolute \(U\) not comparable across models (features standardized per model); four 1–7B models/five layers; descriptive, not mechanistic; 41-D/Euclidean choices; no causal intervention. The paper favors effect sizes and nulls over confirmatory p-values.

### 3.6 Pan, Xu, Peng: Trajectory Topology Loss and Topological Preference Optimization (arXiv:2605.07172)

**Method (0D intervention).** SFT representations: mean-pooled last-layer prompt state \(h^{\text{prompt}}\), model answer state \(h^{\text{model}}\), and gold-answer input embedding \(h^{\text{gold}}\). A batch forms a mixed cloud \(Z=[H^{\text{prompt}};H^{\text{gold}}]\in\mathbb{R}^{2B\times d}\); Euclidean distances + 0D persistence (Union–Find/Kruskal) give **prompt–answer bridges** (cross-label MST merge events). Model trajectory \(v_i^{\text{model}}=h_i^{\text{model}}-h_i^{\text{prompt}}\) is aligned to the topological bridge direction:
\[
\mathcal{L}_{\text{TTL}}=\frac1{|\mathcal B|}\sum_{(p,a)}\big[1-\cos(v^{\text{topo}}_{(p,a)},v^{\text{model}}_p)\big],
\qquad
\mathcal{L}_{\text{SFT}}=\mathcal{L}_{\text{CE}}+\lambda_{\text{topo}}\mathcal{L}_{\text{TTL}} .
\]
For DPO, **TPO** builds topic-specific semantic preference vectors offline (sentence-transformer embeddings, MiniBatch KMeans topics, LLM-labeled positive/negative templates) and aligns the normalized chosen−rejected hidden difference at an intermediate layer (e.g., \(-4\)) with the topic vector, using EMA dynamic weighting. Topo-TPO applies PH to the chosen/rejected cloud.

**Experiments.** Qwen2.5-7B-Instruct with LoRA (\(r=16,\alpha=32\)), 8×A100; UltraChat SFT and Anthropic HH-RLHF DPO. Metrics: reward-model score, pairwise win rate, IFEval, helpfulness/harmlessness, toxicity, LLM-judge win rates. SFT+TTL: RM 67.8 vs 64.2, win 58.4%, IFEval 71.8 vs 68.5, toxicity 0.38 vs 0.45. DPO+TPO: R-Bench 87.2 vs 84.5, AlpacaEval 55.4% vs 52.1%, MT-Bench 8.81 vs 8.65, harmlessness 93.5% vs 90.2%. Replicates on Llama-3-8B; ablations compare per-example, nearest-neighbor, random regularizers.

**Caveats.** 0D only (MST/merge-tree connectivity, not H1); small batch clouds; LoRA on two 7–8B backbones; automatic/LLM-judge metrics with modest gains; λ/topic-count/layer sensitive; TPO uses semantic topic vectors, not PH (only TTL and Topo-TPO use PH). Evidence that **0D topological regularization is practical**, not that high-dimensional LLM topology is aligned.

### 3.7 Zhang et al.: TDA-RC for reasoning chains (arXiv:2604.04942)

**Method.** A reasoning chain is a directed graph of reasoning steps. Each step has a BERT semantic embedding \(s_i\) plus logical attributes: depth \(d_i\), branch id \(b_i\), local connectivity \(c_i\) (degree/clustering coefficient). A frozen orthogonally initialized MLP maps concatenated features to 256-D (Johnson–Lindenstrauss justification). Composite metric \(d_{\text{composite}}=\lambda_s d_{\text{semantic}}+\lambda_l d_{\text{logical}}\); graph edge weights \(\alpha\cos(s_i,s_j)+(1-\alpha)\mathbf{1}[\text{explicit dependency}]\), \(\alpha=0.7\); VR H0/H1 over a non-decreasing scale sequence. Six **topological indicators**: validation rate \(F_{\text{val}}\), connectivity density \(\delta\), loop coherence \(F_{\text{coh}}\), penetrability \(F_{\text{pen}}\), branch diversity \(F_{\text{div}}\), structural complexity \(F_{\text{complexity}}\) (graph + PH quantities). Task-specific **health bands** from correct traces of ToT/GoT/AoT guide an agent to diagnose and repair single-round CoT prompts.

**Experiments.** GPT-4o-mini, Qwen-Turbo, DeepSeek-V3; MATH, OlympiadBench, GSM8K, BBH, MMLU-CF, LongBench, HotpotQA, MuSiQue; temperature 0.2; compared with CoT, CoT-SC, ToT, GoT, FoT, AoT. Reports better accuracy–token-cost trade-off (e.g., 82.9 MATH, 94.4 GSM8K) and cross-task health-band transfer (GSM8K→MATH 82.4 vs 82.7; HotpotQA→MuSiQue 37.6 vs 37.8). Indicator correlations are low-to-moderate (mostly 0.1–0.4), suggesting complementary facets.

**Caveats.** Step clouds are tiny (often 10–30 points), so H1 is very low-sample; semantic embeddings are BERT on step text, not the LLM’s hidden states; several indicators are non-PH graph statistics; health bands require curated correct traces and are task-specific; weights hand-set; API models not mechanistically accessible; evaluation is final accuracy/repair, not causal explanation. Creative TDA of reasoning *structure*, not evidence about LLM latent topology.

### 3.8 Erol et al.: TopoLearner (arXiv:2612.12846)

**Method.** For each attention projection matrix \(W_i\in\mathbb{R}^{n_i\times n_i'}\), take the cloud of its **rows** \(X_i\) (output channels; columns are input mixing and a different object) under cosine-type distance. Build a VR graph at threshold \(\varepsilon\), compute the **0D persistence diagram** (component merge scales), and measure task-induced change by a sliced-Wasserstein distance (\(\widehat{SW}_M\)) between successive PDs. This ranks projections by “topological drift.” Freeze the top three layers per selected projection type; four policies: TopoL1 fixed profile, TopoL2 recompute each task, TopoL3 EMA smoothing, TopoL4 refresh when forgetting exceeds a threshold.

**Experiments.** T5-Large and Llama-3.2-3B; Standard Continual Learning benchmark and Large Number of Tasks benchmark. TopoL2: 80.2% avg accuracy vs 74.9% sequential full FT and 75.2% sequential LoRA; large-task 72.0% vs 69.8%/62.9%; changes 9.1% of pretrained parameters (49% fewer than sequential LoRA) and reduces total adaptation time (including TDA) by 41–58%; top-3 budget sensitivity stable.

**Caveats.** 0D connectivity only (no loops); cosine/angular distance; row-cloud size = hidden dimension; threshold/slicing choices; fixed top-3 budget; standard CL benchmarks, not open-ended alignment; “topology” here is multiscale row connectivity, closely related to kNN/cluster structure and perhaps partly captured by simpler dispersion metrics (not fully ruled out); policy differences modest. Clearest 2026 example of topology choosing **which weights to freeze**.

### 3.9 Withdrawn paper (arXiv:2604.16502)

“Topology-Aware Layer Pruning for Large Vision-Language Models” was withdrawn; the arXiv comment says it reproduced Gardinazzi et al.’s methodology [32] without citation and used the associated repository code/data without disclosure. Its reported numbers should not be treated as independent replication. Use [32] for the zigzag-pruning method and note the misconduct/withdrawal if discussing the paper itself.

### 3.10 Tang et al.: Topological signatures of grokking (arXiv:2605.06352)

**Pipeline.** Two-layer Transformer encoder and 3-layer MLP on modular addition with primes \(p\in\{113,149,197\}\), training fractions 0.20–0.30, 60k steps, five seeds. Clouds: (i) the \(p\) rows of the token-embedding matrix (before positional embeddings) and (ii) second-token hidden states after each encoder layer on the test set; centered and normalized; VR H0/H1 via Ripser; CPU PH ~2 min/model. Compared with Fourier analysis and local intrinsic dimension (TwoNN).

**Findings.** Grokking coincides with a sharp rise in **maximum and total H1 persistence** and a dominant long-lived 1-cycle plus structured secondary features, consistent with cyclic modular structure. Appears across Transformer/MLP and primes; disappears under label randomization / when grokking fails; MNIST is diffuse. Authors call PH descriptive, not mechanistic.

**Caveats.** Small synthetic task/models; tiny clouds (p≈113–197 token rows) where a cyclic embedding is expected; centered/normalized Euclidean; H0/H1 only; a positive control for tracking known cyclic structure, not evidence that arbitrary LLM latent spaces contain interpretable holes.

### 3.11 Additional verified 2023–2026 LLM/TDA results

- **Attention**: Proskurina et al. [42] use directed attention graphs + TDA features (chordality, matching number) to beat fine-tuning baselines on CoLA/RuCoLA. Varadarajan and Songdechakraiwut [43] localize bias to GPT-2 head “hot spots” on StereoSet. Attention topology, not hidden-state PH.
- **Mapper**: Rair et al. [44] apply Mapper to RoBERTa-Large text embeddings; modular regions align with predictions and >98% of components have ≥90% purity even for ambiguous cases, while label alignment drops. Graph-of-clusters, not barcodes.
- **Zigzag attention**: HalluZig [45] treats layerwise attention matrices as a zigzag filtration for hallucination detection, reporting cross-model generalization. Closest verified TDA of attention across layers.
- **Token clouds/steering**: TIPS [46] does per-prompt token-state H0/H1 for ill-posed questions; Guérand and Nguyen [47] use persistence diagrams for more robust topological steering.
- **Sheaf theory**: no verified sheaf-PH pipeline for LLM latents. Closest: [48] (LLM consistency + sheaf lifting) and [49] (sheaf/gauge atlas of superposition). Adjacent theory, not TDA evidence.
- **Gaps**: no rigorous PH of prompt-level attention maps ([42,45] closest); no Mapper-only LLM latent study beyond TopoBERT/Rair; no general algebraic-topology-of-language theory (Hidden Holes [31] closest); no sheaf-PH latent paper; little head-to-head cosine vs Euclidean/raw vs PCA/H0 vs H1.

## 4. Practical TDA pipelines for activation point clouds

### 4.1 A defensible default pipeline

1. **Fix the experimental unit.** A point may be (a) one prompt’s final/decision-token state (Fay/Malhotra/Gardinazzi), (b) one token position (TIPS), (c) one neuron across a layer pair (Fay local), (d) one row of a weight/projection matrix (TopoLearner/grokking), or (e) one reasoning step (TDA-RC). Mixing units makes diagrams incomparable; record layer-index convention (embedding/block/final norm).
2. **Layers and token position.** Default 4–6 evenly spaced layers plus embedding/final; zigzag [32,45] or all layers for layer-coupled questions. Default final/decision token; offer mean-pooled prompt/answer [35] and per-prompt token clouds [46], reporting that pooling changes the object. Malhotra shows pooling last 16 tokens can erase objective separation.
3. **Prompt set.** Same fixed, balanced prompt list across layers/checkpoints/models; pair conditions where possible. n=250 per condition (Malhotra) or 500 (Gardinazzi) is reasonable; 100–400 is the GUI target.
4. **Preprocess transparently.** Center each cloud; optionally L2-normalize (equivalent to cosine ranking), standardize, or PCA-whiten for sensitivity checks. Do **not** make PCA a default topology-preserving step: linear projection can create/destroy H1; if used, state components and repeat on raw features for a subset [31].
5. **Metric.** Default Euclidean after centering ([33,34,39]); for direction-dominated geometry use L2-normalized Euclidean or cosine (TopoLearner [37]; Pan [35]). Report metric; never compare absolute scales across metrics. \(1-\cos\) is not a true metric; use angular distance or normalized Euclidean with VR.
6. **Subsampling.** For n≤400, D≤768 compute the full cloud; if subsampling, use B=16–64 random subsamples of m=100–300 (Malhotra 64×160 from 250; Fay 64×4096 for large n) or greedy farthest-point landmarks. Report mean±s.d. and H1-count distribution. kNN-sparse filtration (Gardinazzi) changes the complex.
7. **Compute PH.** VR, `maxdim=1`, \(\mathbb{Z}/2\), documented threshold. Default `thresh` = max finite pairwise distance (full H0); for H1-focused views a relative cap (e.g., 90th percentile) is allowed if applied identically to all clouds. For planar/low-D, compare alpha/Čech via GUDHI [52].
8. **Featurize.** Save birth/death arrays; derive Betti curves on a common quantile radius grid, H1 count above threshold, max/total H1 persistence, persistence entropy, H0/H1 moments and scale-invariant ratios, infinite H0 components. Normalize counts per point when n differs. Document landscapes/images [15,17].
9. **Test/control/reproduce.** Label permutation, prompt bootstrap, covariance-matched Gaussian/rotation null, token shuffle, checkpoint-order null, geometric baselines (centroid, variance, mean pairwise distance, intrinsic dim). Inference at prompt/cell level, Holm/BH, exploratory labels. Pin versions, seeds, prompt IDs, layers, metric/preprocessing, threshold, m/B, maxdim, coefficients, PCA; save diagrams/tables.

### 4.2 How many points are needed to estimate H1 reliably?

There is no universal number, and any GUI that reports a single threshold should say so. Theory: Niyogi et al. [12] show that recovering the homotopy type of a manifold from samples requires sample size growing with intrinsic dimension, volume, and inverse reach; Chazal et al. [9] give convergence rates for persistence diagrams under sampling conditions. Empirically, the LLM literature spans four regimes:

- **Very small clouds (p≈100–200 points)** can recover an *expected* H1 when the geometry is low-dimensional and clean, e.g., the cyclic token embedding in modular arithmetic (p=113/149/197) [39]. They are not reliable for subtle H1 in 768-D noisy activations.
- **n≈160–250 points** (Malhotra [34]) gives usable **summary features** for tracking changes across checkpoints when averaged over B=64 subsamples and paired with nulls; individual H1 bars should not be over-interpreted.
- **n≈500** (Gardinazzi [32]) supports layerwise zigzag descriptors and phase structure, though the authors still study sensitivity across subsets 100–1000.
- **n≈4096** (Fay [33]) is used for high-confidence per-layer diagrams with GPU Ripser++, and even then they aggregate 64 subsamples and use 41-D summaries.

For a CPU GUI with n=100–400, D≤768: treat **H0** as most stable; treat **H1 count/max persistence/total persistence** as effect sizes requiring subsample stability and a null. If H1 count changes by >30–50% across random subsamples of size 200, or there is no gap between short and long bars, flag “unstable H1; increase n or treat as exploratory.” For noisy clouds in >50 effective dimensions, prefer n≥500–1000 and/or lower-D representation validated by an intrinsic-dimension estimate.

### 4.3 Known instabilities and failure modes

- **Outliers**: bottleneck stability is a bounded-perturbation statement, not an outlier-robustness statement. The empirical distance function is “highly non-robust… even one outlier is deadly” [11]. Use robust filtrations (DTM/kernel distance) or outlier checks; in LLM activations, check norm outliers and prompt-length outliers before PH.
- **Distance concentration/high dimension**: relative contrast shrinks with dimension [13]; in 768–4096-D, pairwise distances may be dominated by norm/anisotropy. Center, normalize, or use cosine; compare against an isotropic Gaussian null matched in dimension/sample size (Malhotra [34]) and ideally a **covariance-matched** Gaussian/random-rotation null. Do not interpret absolute radii.
- **Topological noise**: short bars near the diagonal are expected finite-sample noise. Fasy et al. [10] give confidence sets; Gardinazzi et al. [32] call features that die at the scale they form “topological noise.” Report persistence thresholds relative to the diagram/diagonal, not arbitrary small ε.
- **Metric/preprocessing sensitivity**: Euclidean vs cosine, raw vs PCA, centering vs standardization can change H1 count. Fitz et al. note PCA/projection can mislead [31]; TDA-RC’s random projection to 256-D is justified only by Johnson–Lindenstrauss distance preservation, which does not guarantee homology preservation for sparse samples [36]. Always run at least one preprocessing sensitivity check.
- **Pseudoreplication/multiple comparisons**: overlapping subsamples are not independent; do inference at prompt/cell level (Malhotra [34]) and use Holm/BH with pre-specified primaries. 41 features × layers × checkpoints × models is a large search space.
- **Sample-size/confound artifacts**: H0 has n−1 finite bars; H1 count/total persistence grow with n and threshold; compare same n/threshold or use normalized features. Differences can reflect prompt length, token frequency, class imbalance, layer norm, activation scale, or data. Use token shuffling [32], label permutation [39], checkpoint-order null [34], and geometric baselines [34].
- **Causal overreach**: PH is descriptive; a long-lived H1 bar is not a “concept loop” and may be a coordinate/manifold artifact. Interventions (topological steering [47], TTL/TPO [35], TopoLearner [37]) are needed for causal claims.

### 4.4 Statistical protocol (suggested defaults for a GUI)

| Test | What it targets | Suggested default |
|---|---|---|
| Label permutation | Is the condition difference larger than random label assignment? | ≥2000 permutations at prompt/cell level; permute condition labels within matched pairs where possible |
| Prompt bootstrap | CI for metrics/effect sizes | ≥1000 resamples of prompts; BCa or percentile CI; report effect size (Hedges’ g/Cliff’s δ) not only p |
| Isotropic Gaussian null | Is topology more than random high-D noise? | 50–100 clouds matched in n and D; better: covariance-matched Gaussian or random rotation of residuals |
| Checkpoint-order null | Is temporal concentration real? | Shuffle checkpoint order (≥1000) and recompute velocity concentration [34] |
| Token shuffle | Is structure due to word order vs unigram frequency? | Shuffle tokens within prompts, preserve length/unigram distribution [32] |
| Geometric baselines | Is topology adding information beyond simple geometry? | Centroid drift, total variance, mean pairwise distance, participation ratio/TwoNN intrinsic dim |
| Multiple comparisons | False discoveries across features/layers | Holm (FWER) for confirmatory family, BH (FDR) for exploratory; report both raw and adjusted |

## 5. Tooling

### 5.1 Library comparison (PyPI probe 2026-12-20)

| Tool | Main use | Language/API | Notes |
|---|---|---|---|
| **Ripser** / `ripser` (PyPI 0.7.1) | VR barcodes H0/H1/H2 | C++ core, Python `ripser(X, maxdim=1, thresh=..., coeff=2, metric='euclidean')` | Implicit coboundary + apparent pairs; fast, memory-efficient; supports distance matrix, `metric='cosine'`, sparse distance matrices. Bauer [50]; Ripser.py [51]. The default choice for CPU GUI. |
| **persim** (0.4.3) | Diagram distances/vectorizations | Python; `bottleneck`, `wasserstein`, `sliced_wasserstein`, `PersistenceImager`, `PersistenceLandscape` | Stable with infinite H0 bars; practice with truncation and diagonal matching. |
| **scikit-tda** (1.1.1) | Umbrella / tutorials | Python | Bundles/maintains ripser, persim, kmapper, etc.; useful docs. |
| **GUDHI** (3.13.0) | Many complexes + PH | C++/Python; alpha, Čech, Rips, cubical, witness, bottleneck/Wasserstein, persistence representations | Best for alpha/Čech/low-D, cubical images, sparse complexes. Paper [52]. |
| **giotto-tda** (0.6.2) | sklearn-style TDA pipelines | Python; `VietorisRipsPersistence`, `CubicalPersistence`, `BettiCurve`, `PersistenceLandscape`, `PersistenceImage`, `PersistenceEntropy`, `Amplitude` | Good for prototyping feature pipelines and plots; C++ backends; check dependency/wheel compatibility. Paper [53]. |
| **KeplerMapper** (`kmapper` 2.1.0) | Mapper graph | Python | Filter/cover/cluster graph, not barcodes; interactive viz; hyperparameter-sensitive. Paper [54]. |
| **torch_topological** (0.1.9) | Differentiable topology layers | PyTorch | For PH-based losses/regularization, not post hoc GUI; repo `aidos-lab/pytorch-topological`. |
| **Dionysus** (2.2.3) | Persistence/zigzag, C++/Python | C++/Python | Flexible filters/zigzag; Python package available; source at `mrzv/dionysus`. |
| **Eirene** | High-performance PH, Julia | Julia | Not a PyPI package; use Julia or call via subprocess; repo `Eetion/Eirene.jl`. |
| **Ripser++** | GPU VR barcodes | C++/CUDA | Up to ~30× speedup over CPU Ripser under sampling conditions; memory ~2.1 GB per 4096-point complex truncated at dim 2 on A100 [55,33]. Not needed for n≤400 CPU GUI. |

### 5.2 Minimal API sketches (pseudocode)

```text
# Ripser.py: full cloud, H0/H1
D = pairwise_distances(X, metric="euclidean")          # or metric="cosine" after L2 norm
out = ripser(D, distance_matrix=True, maxdim=1, thresh=np.inf, coeff=2)
H0, H1 = out["dgms"][0], out["dgms"][1]
# H0 has one inf death per component; finite deaths == MST edge lengths.

# Betti curve on a radius grid
r = np.quantile(D[np.triu_indices(n,1)], np.linspace(0, 0.99, 100))
betti1 = np.array([np.sum((H1[:,0] <= e) & (H1[:,1] > e)) for e in r])

# Diagram distances (persim), skipping inf H0 bars
from persim import bottleneck, wasserstein
d_b = bottleneck(H1_a[H1_a[:,1] < np.inf], H1_b[H1_b[:,1] < np.inf])
d_w2 = wasserstein(PD_a, PD_b, order=2)

# giotto-tda sketch
from gtda.homology import VietorisRipsPersistence
from gtda.diagrams import BettiCurve, PersistenceEntropy, Amplitude
VR = VietorisRipsPersistence(homology_dimensions=[0,1], metric="euclidean")
Dgms = VR.fit_transform(X[None, :, :])   # shape (n_samples, n_points, 2)
```

No application code is included here; these are API shapes only. For a GUI, wrap `ripser`/`persim` behind a job queue and cache diagrams by `(dataset, model, layer, condition, preprocessing, metric, threshold, subsample_seed)`.

### 5.3 Cost notes

VR H1 needs edges and triangles: naive worst-case \(O(n^3)\) memory/time in simplices, so n=400 in 768-D is near the practical ceiling for a laptop without sparsity; n≤400 with Ripser is usually seconds to low minutes per cloud, whereas repeated B=32 subsamples can multiply that. Ripser’s apparent-pair optimization makes it much faster than naive boundary matrix reduction [50]; GPU Ripser++ is for n=4096-scale clouds [55]. If the GUI offers many layers/conditions, precompute pairwise distances and use PCA/landmark/sparse kNN only after a full-cloud sanity check. `persim` bottleneck/Wasserstein on small H1 diagrams is cheap; compare only diagrams with similar numbers of bars or use truncated metrics.

## 6. Recommended implementation for a CPU-friendly GUI

### 6.1 Functions and metrics

Implement the following as pure functions with explicit inputs/config:

1. `extract_cloud(activations, layer, token_position, pooling, condition)` → \(X\in\mathbb{R}^{n\times D}\). Return prompt IDs and masks.
2. `preprocess(X, center=True, l2_normalize=False, pca_components=None, standardize=False)` → \(X'\) plus a record of choices. Default: center only; offer L2-normalize; PCA is opt-in for speed/visualization with a warning.
3. `compute_ph(X', metric='euclidean', maxdim=1, thresh_quantile=1.0, coeff=2, subsample_m=None, B=1, seed=0)` → list of diagrams, per-subsample features, and a `stability` summary.
4. `betti_curves(diagrams, radius_grid='quantile', n_grid=100)` → H0/H1 curves on a common normalized radius grid (e.g., pairwise distance quantiles or fractions of median pairwise distance).
5. `diagram_metrics(diagrams)`: H0/H1 bar counts, infinite components, max persistence, total persistence, persistence entropy, mean/median/quartiles of birth/death/persistence, scale-invariant ratios; optional persistence landscapes/images.
6. `intrinsic_dim(X)`: participation ratio \((\sum \lambda_i)^2/\sum \lambda_i^2\) from PCA eigenvalues, effective rank (entropy of normalized eigenvalues), and optionally TwoNN estimator; show alongside PH because “H1 count” and “intrinsic dimension” can both change with PCA/normalization.
7. `layerwise_table`: layer × (n, intrinsic dim, H0 components, H1 count/max/total persistence/entropy, subsample stability, null effect/p) → CSV.
8. `compare_conditions`/`compare_layers`: truncated Wasserstein/bottleneck + permutation/bootstrap CIs.
9. `nulls`: label permutation, covariance-matched Gaussian/rotation, token shuffle, checkpoint-order, geometric baselines.
10. `export`: JSON manifest (config, versions, hashes, prompt IDs), `.npz` diagrams, CSV tables, optional Plotly/Altair views.

### 6.2 Default hyperparameters (n≈100–400, D≤768)

- Point cloud: centered final/decision-token hidden states; optionally L2-normalized; Euclidean distance (or cosine as a toggle).
- PH: `maxdim=1`, `coeff=2`, `thresh` = full max pairwise distance for H0; report H1 at a relative cap if desired (e.g., 90th percentile of pairwise distances), same cap for all clouds.
- PCA: off by default; if on, retain e.g. 50 components and show explained variance; never compare raw vs PCA as if interchangeable.
- Subsampling: if n≤300, full cloud; for stability estimate B=32 random subsamples of m=min(200,n) (or full if n≤200), seed fixed; report mean±s.d. and the fraction of subsamples with H1 count>0.
- Radius grid: 100 quantiles of the pairwise distance distribution (same formula per cloud) or fractions of the median pairwise distance; display actual radius in tooltip.
- Nulls: 50–100 covariance-matched Gaussian clouds; 1000–2000 label permutations (if labels); 1000 checkpoint-order shuffles (if temporal); 200 token shuffles (if text available).
- Multiple comparisons: Holm for the layerwise primary family (H1 count, max persistence, total persistence, entropy, intrinsic dim); BH for exploratory feature families; display both.
- Stability flag: H1 unstable if IQR/median across subsamples > 0.5 or if fewer than 80% of subsamples have any H1 bar; H0 stable if components consistent across subsamples.

### 6.3 Synthetic tests (must pass before trusting real results)

1. **Circle** in 2D or 10D: 100–200 points on \(S^1\); expect H0=1, H1=1 dominant long bar; H1 max persistence near diameter; H1 count may include short noise bars.
2. **Two well-separated clusters**: H0=2 at a scale between intra- and inter-cluster distances; H0 finite bars = n−2; H1≈0.
3. **Line segment** with small noise: intrinsic dimension ≈1; H0=1; H1≈0; PCA participation ratio ≈1.
4. **Figure-eight** (two circles touching): H1 should be 2 (two loops) if sampled densely enough; good test of H1 count thresholding.
5. **Torus** (optional): sample a 2D torus in 3D/4D; with maxdim=2 expect H0=1, H1=2, H2=1. H2 requires `maxdim=2` and is much slower; for a CPU GUI, test H1=2 with maxdim=1 and note H2 is not computed. Keep the sample small (≤150) and use alpha/Čech or VR with dense sampling.
6. **Gaussian noise**: isotropic Gaussian in D=768, n=200 should show many short bars/no dominant H1; compare to the same null displayed in the GUI.
7. **PCA/linear projection control**: rotate/project the circle into 50D; H1 should persist under a distance-preserving projection but may fail after aggressive PCA; demonstrates why preprocessing matters.

Use fixed seeds and assert expected qualitative outcomes (H1 count ≥1 for circle, H0 components=2 for clusters, intrinsic dim near 1 for line). Do not assert exact Betti numbers on noisy subsamples; assert significance vs null and stability across subsamples.

### 6.4 Presenting caveats so users do not over-interpret “topology”

The GUI should display an always-visible “What this is / is not” panel:

- “This is the multiscale shape of a **finite sample** under a chosen metric, preprocessing, layer, token position, and threshold—not the topology of the model, language, or ‘reality’.”
- Show a sensitivity strip (raw/centered/L2-normalized, Euclidean/cosine, full/PCA, full/subsample); label “preprocessing-dependent” if the conclusion flips.
- Show null distribution + effect size next to every H1 claim; default to H1 count/max persistence with bootstrap CI, not a lone barcode.
- Explain H0: finite bars are MST edge lengths/single-linkage merges; H0 count is n−components, not a complexity score. Avoid a giant “β0 complexity” badge.
- Warn that long-lived H1 can come from density, anisotropy, or algorithmic structure; “topological compression” is a statistical signature, not mechanism (Fay [33] stresses complementarity with linear methods).
- For per-prompt token clouds [46] and tiny reasoning graphs [36], show n; n<100 makes H1 exploratory. Mark preprints/venues; flag withdrawn [38]; export manifest + diagrams for reproduction.

## 7. Verification notes and limitations

All numbered arXiv records were checked against arXiv abstract/API metadata (title, date, authors); Crossref was used for journal/book DOIs; PyPI versions were probed on 2026-12-20. The exact-title search for “Topological Data Analysis of Neural Network Loss Landscapes”/“Persistent homology of loss landscapes” (Ballester et al.) yielded no verified record; see [21,23–25]. arXiv:2604.16502 was verified as **withdrawn** (attribution/reproduction problem with [32]) and is listed only as a caution. Coverage is broad but not exhaustive; 2026 papers include preprints/workshop papers. The report separates descriptive PH, topology as a training/pruning loss, and graph/Mapper/sheaf methods because conflating them is a common source of overclaiming.

## References

1. Edelsbrunner, H., Letscher, D., Zomorodian, A. “Topological Persistence and Simplification.” *Discrete & Computational Geometry* 28, 511–533 (2002). DOI: 10.1007/s00454-002-2885-2.
2. Zomorodian, A., Carlsson, G. “Computing Persistent Homology.” *Discrete & Computational Geometry* 33, 249–274 (2005). DOI: 10.1007/s00454-004-1146-y.
3. Carlsson, G. “Topology and data.” *Bulletin of the American Mathematical Society* 46(2), 255–308 (2009). DOI: 10.1090/S0273-0979-09-01249-X.
4. Cohen-Steiner, D., Edelsbrunner, H., Harer, J. “Stability of Persistence Diagrams.” *Discrete & Computational Geometry* 37, 103–120 (2007). DOI: 10.1007/s00454-006-1276-5.
5. Chazal, F., de Silva, V., Glisse, M., Oudot, S. *The Structure and Stability of Persistence Modules.* Springer (2016). DOI: 10.1007/978-3-319-42545-0.
6. Chazal, F., Michel, B. “An introduction to Topological Data Analysis: fundamental and practical aspects for data scientists.” arXiv:1710.04019 (2017); *Frontiers in Artificial Intelligence* 4:667963 (2021).
7. Otter, N., Porter, M.A., Tillmann, U., Grindrod, P., Harrington, H.A. “A roadmap for the computation of persistent homology.” *EPJ Data Science* 6:17 (2017). arXiv:1506.08903.
8. Bubenik, P. “Statistical topological data analysis using persistence landscapes.” *Journal of Machine Learning Research* 16:77–102 (2015). arXiv:1207.6437.
9. Chazal, F., Glisse, M., Labruère, C., Michel, B. “Optimal rates of convergence for persistence diagrams in Topological Data Analysis.” arXiv:1305.6239 (2013).
10. Fasy, B.T., Lecci, F., Rinaldo, A., Wasserman, L., Balakrishnan, S., Singh, A. “Confidence sets for persistence diagrams.” *Annals of Statistics* 42(6):2301–2339 (2014). arXiv:1303.7117.
11. Chazal, F., Fasy, B.T., Lecci, F., Michel, B., Rinaldo, A., Wasserman, L. “Robust Topological Inference: Distance To a Measure and Kernel Distance.” arXiv:1412.7197 (2014).
12. Niyogi, P., Smale, S., Weinberger, S. “Finding the Homology of Submanifolds with High Confidence from Random Samples.” *Discrete & Computational Geometry* 39, 419–441 (2008). DOI: 10.1007/s00454-008-9053-2.
13. Beyer, K., Goldstein, J., Ramakrishnan, R., Shaft, U. “When Is ‘Nearest Neighbor’ Meaningful?” *ICDT 1999.* DOI: 10.1007/3-540-49257-7_15.
14. Chintakunta, H., Gentimis, T., Gonzalez-Diaz, R., Jimenez, M.-J., Krim, H. “An entropy-based persistence barcode.” *Pattern Recognition* 48(2):391–401 (2015). DOI: 10.1016/j.patcog.2014.06.023.
15. Ali, D., Asaad, A., Jimenez, M.-J., Nanda, V., Paluzo-Hidalgo, E., Soriano-Trigueros, M. “A Survey of Vectorization Methods in Topological Data Analysis.” *IEEE TPAMI* 45(12):14069–14080 (2023). DOI: 10.1109/TPAMI.2023.3308391.
16. Naitzat, G., Zhitnikov, A., Lim, L.-H. “Topology of Deep Neural Networks.” *Journal of Machine Learning Research* 21(184):1–40 (2020). arXiv:2004.06093.
17. Grigsby, J.E., Lindsey, K., Masden, M. “Local and global topological complexity measures of ReLU neural network functions.” arXiv:2204.06062 (2022).
18. Rieck, B., Togninalli, M., Bock, C., Moor, M., Horn, M., Gumbsch, T., Borgwardt, K. “Neural Persistence: A Complexity Measure for Deep Neural Networks Using Algebraic Topology.” *ICLR 2019.* arXiv:1812.09764.
19. Ramamurthy, K.N., Varshney, K.R., Mody, K. “Topological Data Analysis of Decision Boundaries with Application to Model Selection.” arXiv:1805.09949 (2018).
20. Moor, M., Horn, M., Rieck, B., Borgwardt, K. “Topological Autoencoders.” *ICML 2020.* arXiv:1906.00722.
21. Horoi, S., Huang, J., Rieck, B., Lajoie, G., Wolf, G., Krishnaswamy, S. “Exploring the Geometry and Topology of Neural Network Loss Landscapes.” *Advances in Intelligent Data Analysis XX* (IDA 2022), LNCS. DOI: 10.1007/978-3-031-01333-1_14.
22. Wheeler, M., Bouza, J., Bubenik, P. “Activation Landscapes as a Topological Summary of Neural Network Performance.” *IEEE BigData 2021.* DOI: 10.1109/BigData52589.2021.9671368.
23. Ballester, R., Arnal Clemente, X., Casacuberta, C., Madadi, M., Corneanu, C.A. “Predicting the generalization gap in neural networks using topological data analysis.” *Neurocomputing* (2024). DOI: 10.1016/j.neucom.2024.127787.
24. Ballester, R., Casacuberta, C., Escalera, S. “Topological Data Analysis for Neural Network Analysis: A Comprehensive Survey.” arXiv:2312.05840 (2023/2024).
25. Ballester, R., Casacuberta, C., Escalera, S. *Topological Data Analysis for Neural Networks.* Springer (2026). DOI: 10.1007/978-3-032-08283-1; chapter “Training Dynamics and Loss Functions”: DOI 10.1007/978-3-032-08283-1_7.
26. Balderas, L., Lastra, M., Benítez, J.M. “Can persistent homology whiten Transformer-based black-box models? A case study on BERT compression.” arXiv:2312.10702 (2023); *Applied Sciences* 15:390 (2025).
27. Michel, P., Ravichander, A., Rijhwani, S. “Does the Geometry of Word Embeddings Help Document Classification? A Case Study on Persistent Homology-Based Representations.” *RepL4NLP 2017.* DOI: 10.18653/v1/W17-2628.
28. Rathore, A., Zhou, Y., Srikumar, V., Wang, B. “TopoBERT: Exploring the topology of fine-tuned word representations.” *Information Visualization* 22(4) (2023). DOI: 10.1177/14738716231168671.
29. Hensel, F., Moor, M., Rieck, B. “A Survey of Topological Machine Learning Methods.” *Frontiers in Artificial Intelligence* 4:681108 (2021). DOI: 10.3389/frai.2021.681108.
30. Zhang, B., He, Z., Lin, H. “A comprehensive review of deep neural network interpretation using topological data analysis.” *Neurocomputing* 609:128513 (2024). DOI: 10.1016/j.neucom.2024.128513.
31. Fitz, S., Romero, P., Schneider, J.J. “Hidden Holes: topological aspects of language models.” arXiv:2406.05798 (2024).
32. Gardinazzi, Y., Viswanathan, K., Panerai, G., Ansuini, A., Cazzaniga, A., Biagetti, M. “Persistent Topological Features in Large Language Models.” arXiv:2410.11042 (2024; ICML 2025).
33. Fay, A., García-Redondo, I., Wang, Q., Dubossarsky, H., Monod, A. “The Shape of Adversarial Influence: Characterizing LLM Latent Spaces with Persistent Homology.” arXiv:2505.20435 (2025/2026; ICLR 2026).
34. Malhotra, N., Ambadkar, J., Gupta, A., Kasivel, K., Schwarz, A., Ferry, K., Monod, A. “Tracking Representation Dynamics in Large Language Models with Persistent Homology.” arXiv:2606.19542 (2026).
35. Pan, Y., Xu, K., Peng, B. “Topology-Enhanced Alignment for Large Language Models: Trajectory Topology Loss and Topological Preference Optimization.” arXiv:2605.07172 (2026; ACL 2026).
36. Zhang, J., Sun, Q., Zhang, C., Wang, X., Huang, Z., Zhou, Y., Zheng, P., Tai, C.A., Bae, S.-H., Ma, Z., Qin, C., Guo, J., Yang, Y., Shen, H. “TDA-RC: Task-Driven Alignment for Knowledge-Based Reasoning Chains in Large Language Models.” arXiv:2604.04942 (2026).
37. Erol, A., Ngo, T.G.B., Karmaker, S., Akcora, C.G., Shah, M. “TopoLearner: Topological Continual Learning for Large Language Models.” arXiv:2612.12846 (2026).
38. Zheng, P., Zhang, C., Wen, Y., et al. “Topology-Aware Layer Pruning for Large Vision-Language Models.” arXiv:2604.16502 (2026; **withdrawn**; arXiv comment states reproduction/attribution issue with [32]).
39. Tang, Y., Wang, Q., García-Redondo, I., Monod, A. “Topological Signatures of Grokking.” arXiv:2605.06352 (2026).
40. Uchendu, A., Le, T. “Topological Data Analysis Applications in Natural Language Processing: A Survey.” arXiv:2411.10298 (2024).
41. Sekuloski, P., Kitanovski, D., Goshev, I., Mishev, K., Misheva, M.S., Ristovska, V.D. “Exploring the Potential of Topological Data Analysis for Explainable Large Language Models: A Scoping Review.” *Mathematics* 14(2):378 (2026). DOI: 10.3390/math14020378.
42. Proskurina, I., Piontkovskaya, I., Artemova, E. “Can BERT eat RuCoLA? Topological Data Analysis to Explain.” *Slavic NLP @ EACL 2023.* arXiv:2304.01680.
43. Varadarajan, K., Songdechakraiwut, T. “Augmenting Bias Detection in LLMs Using Topological Data Analysis.” arXiv:2508.07516 (2025).
44. Rair, N., Goupil, A., Vrabie, V., Chochoy, E. “When Annotators Disagree, Topology Explains: Mapper, a Topological Tool for Exploring Text Embedding Geometry and Ambiguity.” *EMNLP 2025.* arXiv:2510.17548.
45. Samaga, S.N., Gonzalez Arroyo, G., Dey, T.K. “HalluZig: Hallucination Detection using Zigzag Persistence.” arXiv:2601.01552 (2026).
46. Jiang, G., Tang, S., Imani, M., Bastian, N.D., Lan, T. “TIPS: Topological Ill-Posedness Probing and Steering in Large Language Models.” arXiv:2606.23590 (2026).
47. Guérand, B., Nguyen, T.M. “Topological Steering.” arXiv:2609.00597 (2026).
48. Huntsman, S., Robinson, M., Huntsman, L. “Prospects for inconsistency detection using large language models and sheaves.” arXiv:2401.16713 (2024).
49. Javidnia, H. “A Gauge Theory of Superposition: Toward a Sheaf-Theoretic Atlas of Neural Representations.” arXiv:2603.00824 (2026).
50. Bauer, U. “Ripser: efficient computation of Vietoris–Rips persistence barcodes.” *Journal of Applied and Computational Topology* 5, 391–423 (2021). arXiv:1908.02518.
51. Tralie, C., Saul, N., Bar-On, R. “Ripser.py: A Lean Persistent Homology Library for Python.” *Journal of Open Source Software* (2018). DOI: 10.21105/joss.00925.
52. Maria, C., Boissonnat, J.-D., Glisse, M., Yvinec, M. “The GUDHI Library: Simplicial Complexes and Persistent Homology.” *Mathematical Software – ICMS 2014*, LNCS. DOI: 10.1007/978-3-662-44199-2_28.
53. Tauzin, G., Lupo, U., Tunstall, L., Burella Pérez, J., Caorsi, M., Reise, W., Medina-Mardones, A., Dassatti, A., Hess, K. “giotto-tda: A Topological Data Analysis Toolkit for Machine Learning and Data Exploration.” arXiv:2004.02551 (2020); *JMLR* 22 (2021).
54. van Veen, H.J., Saul, N., Eargle, D., Mangham, S.W. “Kepler Mapper: A flexible Python implementation of the Mapper algorithm.” *Journal of Open Source Software* (2019). DOI: 10.21105/joss.01315.
55. Zhang, S., Xiao, M., Wang, H. “GPU-Accelerated Computation of Vietoris–Rips Persistence Barcodes.” *SoCG 2020.* arXiv:2003.07989.

### Software and documentation URLs (not numbered academic references)

- `torch_topological`: https://github.com/aidos-lab/pytorch-topological (PyPI 0.1.9; docs https://pytorch-topological.readthedocs.io/)
- `Dionysus`: https://github.com/mrzv/dionysus (PyPI `dionysus` 2.2.3; docs https://www.mrzv.org/software/dionysus2)
- `Eirene` (Julia): https://github.com/Eetion/Eirene.jl
- `scikit-tda`: https://scikit-tda.org; `persim`: https://github.com/scikit-tda/persim; `ripser.py`: https://github.com/scikit-tda/ripser.py; `kmapper`: https://kepler-mapper.scikit-tda.org
- `giotto-tda`: https://github.com/giotto-ai/giotto-tda; `GUDHI`: https://gudhi.inria.fr/python/latest/; `KeplerMapper`: http://kepler-mapper.scikit-tda.org
- Ripser (original C++): https://ripser.org

