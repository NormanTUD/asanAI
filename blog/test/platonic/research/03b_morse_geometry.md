# 03b — Morse Theory, Scalar-Field Topology, Representation Geometry, and Trajectories in Neural Networks and LLMs

*Research memo for a mechanistic-interpretability project. Part 2 of 2. Prepared 20 December 2026. All arXiv IDs, titles, and quoted claims were checked against arXiv, Crossref, JMLR, or the original page; 2025–2026 entries are marked as preprints where appropriate.*

---

## 0. Executive orientation

There are four different objects that get conflated in this literature:

1. **The network function** \(F_\theta:\mathbb{R}^{n}\to\mathbb{R}\) (or \(\mathbb{R}^{n}\to\mathbb{R}^{k}\)), studiable by piecewise-linear (PL) Morse theory on its input-space polyhedral complex.
2. **The loss landscape** \(L(\theta)\) over parameters, studiable by critical-point/merge-tree/persistence methods on low-dimensional subspaces or full sampled point clouds.
3. **The representation map** \(h_\ell:\mathcal{X}\to\mathbb{R}^{d}\) at layer \(\ell\), studiable by intrinsic dimension, anisotropy, covariance rank, graph curvature, and scalar-field topology on the point cloud \(\{h_\ell(x_i)\}\).
4. **A trajectory** \(x_0,x_1,\ldots,x_L\) through layers for one prompt or token, studiable by trajectory curvature/straightening, logit-lens readouts, persistent homology, and (as proposed here) scalar-field Morse analysis of \(f(\ell)\).

Most “Morse theory and neural networks” papers study (1); almost none study (4) with Morse theory. This memo separates proved from measured, and mathematically valid graph statements from heuristic local-extrema counts.

---

## 1. Morse theory essentials

### 1.1 Smooth Morse theory

Let \(M\) be a smooth \(n\)-manifold and \(f:M\to\mathbb{R}\) smooth. A point \(p\) is **critical** if \(df_p=0\); it is **nondegenerate** if the Hessian \(H_p f\) is invertible, with **Morse index** \(\lambda(p)\) = number of negative eigenvalues. A **Morse function** has only nondegenerate critical points. The Morse lemma gives \(f(x)=f(p)-|x_-|^2+|x_+|^2\), \(x_-\in\mathbb{R}^{\lambda}\), \(x_+\in\mathbb{R}^{n-\lambda}\). Thus near an index-\(\lambda\) point the sublevel set \(M^c=\{f\le c\}\) changes by attaching a \(\lambda\)-handle \(D^\lambda\times D^{n-\lambda}\) along \(\partial D^\lambda\times D^{n-\lambda}\): the handle decomposition. The **Morse inequalities** are \(c_k\ge b_k\), \(\sum_k(-1)^k c_k=\chi(M)\), and the strong inequalities \(\sum_{k\le j}(-1)^{j-k}c_k\ge\sum_{k\le j}(-1)^{j-k}b_k\), where \(c_k\) is the number of index-\(k\) critical points and \(b_k=\dim H_k(M)\). Equalities for all \(k\) are “perfect.” See Milnor [1].

The negative gradient flow \(\dot x=-\nabla f(x)\) has stable and unstable manifolds \(W^s(p),W^u(p)\) of dimensions \(n-\lambda(p)\) and \(\lambda(p)\). If all intersections \(W^u(p)\pitchfork W^s(q)\) are transverse (the **Morse–Smale** condition), the **Morse–Smale complex** has cells equal to connected components of \(W^u(p)\cap W^s(q)\); its \(k\)-cells correspond to index-\(k\) critical points and its boundary encodes gradient-flow incidence. This is the smooth object approximated by discrete Morse theory and merge/contour trees.

### 1.2 Discrete Morse theory (Forman)

Discrete Morse theory replaces differential topology by combinatorial matching. Let \(K\) be a finite CW or simplicial complex. A **discrete Morse function** is a map \(f:K\to\mathbb{R}\) such that for every cell \(\sigma\):

- at most one coface \(\tau\supset\sigma\) with \(\dim\tau=\dim\sigma+1\) satisfies \(f(\tau)\le f(\sigma)\);
- at most one face \(\rho\subset\sigma\) with \(\dim\rho=\dim\sigma-1\) satisfies \(f(\rho)\ge f(\sigma)\).

A cell is **critical** if neither exception occurs. A **discrete vector field** \(V\) is a set of pairs \((\sigma,\tau)\) with \(\sigma\subset\tau\), \(\dim\tau=\dim\sigma+1\), each cell in at most one pair. Pairs from \(f\) form its **discrete gradient vector field**. A **V-path** is an alternating sequence \((\sigma_1,\tau_1),\ldots,(\sigma_m,\tau_m)\) with \(\sigma_i\subset\tau_i\), \(\sigma_{i+1}\subset\tau_i\), \(\sigma_{i+1}\ne\sigma_i\). The field is **acyclic** if there is no closed V-path; acyclic matchings are exactly the discrete gradient vector fields of discrete Morse functions [2,3]. The Morse complex has critical \(k\)-cells as chains and boundary maps counting gradient paths; its homology is \(H_*(K)\). Thus the discrete Morse inequalities hold with critical \(k\)-cells, and the Euler characteristic is \(\sum_k(-1)^k c_k\). A matching is **perfect** if \(c_k=b_k\) for all \(k\); a relatively perfect matching instead matches the relative homology of each sublevel quotient.

Two points are easy to miss:

- **Index is cell dimension, not Hessian signature.** A critical 1-cell has index 1, a critical 2-cell index 2, and so on. On a graph (1-dimensional CW complex) there are only critical 0- and 1-cells.
- **Local maxima need not be critical cells.** Take a path \(a-b-c\) with \(f(a)=0,f(b)=2,f(c)=1\). The lower-star matching pairs \(bc\) with \(c\) and \(ab\) with \(b\); only \(a\) is critical, and there is no critical 1-cell. This is a perfect discrete Morse function (the path is contractible). The local maximum \(b\) is a smooth index-1 critical point but not a discrete critical cell. On a connected graph with one cycle, the cycle-closing edge is a critical 1-cell, so a perfect DGVF has \(b_0=1\) critical vertex and \(b_1=1\) critical edge. Smooth maxima and “saddle” vertices have been paired away: **perfect discrete Morse theory records homology generators, not every geometric extremum**; a *relatively perfect* field records every PL critical point (see §2).

**PL Morse theory.** For a PL function on a polyhedral complex, a vertex is PL critical when the topology of its lower link is nontrivial; the index is computed from reduced homology of the lower link (for a PL \(n\)-manifold, the sum of reduced Betti numbers). In dimensions \(d\le4\), homologically regular implies strongly regular, but this fails in \(d\ge5\) [8]. ReLU canonical polyhedral complexes are generally not simplicial manifolds and may have flat cells and non-manifold vertices.

### 1.3 Lower-star filtrations, merge trees, contour trees, Reeb graphs, and 0-dimensional persistence

Let \(K\) be a simplicial complex with a scalar \(f_0:V(K)\to\mathbb{R}\) on vertices. The **lower-star filtration** is
\[
K_t=\{\sigma\in K:\max_{v\in\sigma} f_0(v)\le t\}.
\]
Thus a simplex enters when its highest-valued vertex enters (the “maximum-vertex rule”). The **lower-star function** on cells is \(f(\sigma)=\max_{v\in\sigma} f_0(v)\). It is not automatically a discrete Morse function in Forman’s strict sense; it is a filtered function, and persistence computes the homology of the filtration. The lower-star filtration is the standard way to turn a scalar field on points into a filtered complex [4,5,10].

**0-dimensional persistence on a graph.** Process vertices in increasing \(f_0\). Each new vertex starts a component (birth); edge \(e=(u,v)\) appears at \(\max(f_0(u),f_0(v))\), and if it joins two components the younger one dies. Union–find records (birth, death): a local minimum is born, and a **merge saddle** is the level where two sublevel components join. If \(G\) is connected with unique global minimum, the global minimum is the one essential 0-class; finite bars are (minimum, merge saddle) pairs. The **merge tree** has local minima as leaves and merge events as internal nodes; the **0D persistence diagram/barcode** is the multiset of branch lengths. The tree retains which components merged; the barcode forgets it [7].

**Maxima and split trees.** Applying the same construction to \(-f_0\) pairs local maxima with **split saddles**. A **contour tree** combines the sublevel merge tree and superlevel split tree; for a simply connected domain it is the **Reeb graph**, the quotient of the domain by connected components of level sets. General Reeb graphs can have cycles. Carr–Snoeyink–Axen compute contour trees in all dimensions by tracking mergers and splits [6]. On a cyclic graph the Reeb graph is a cycle, so merge/contour trees do not encode the loop.

**Persistence vs. discrete Morse.** Persistence pairs are algebraic birth/death pairs; discrete Morse pairs are acyclic matchings. Mischaikow–Nanda [4] construct a filtration-compatible Morse function whose critical cells encode persistent homology, rather than treating every persistence pair as a discrete Morse pair. On a graph, union–find merge pairs plus cycle-closing edges give a perfect DGVF, but finite persistence pairs are cancellations in the persistence sense, not critical cells in the final perfect matching. To count minima, maxima, and merge/split saddles, use the persistence pairing/merge tree, not only Betti numbers.

**Lower-star caveats.** The maximum-vertex rule can make higher-dimensional simplices enter simultaneously with faces, filling features immediately and hiding them from the persistence diagram; Abaa–Islambekov [10] propose alternative filtrations. On a graph there are no 2-cells, so H1 classes born from cycles never die. A kNN graph therefore cannot see index-2 saddles or loop deaths via sublevel persistence; seeing them requires a 2-complex (Rips/alpha/Delaunay) and a scale filtration, adding a second parameter and its own artifacts.

### 1.4 Approximating Morse critical points of a sampled scalar field

From a finite sample \(\{(x_i,f(x_i))\}\) one can:

1. **Choose a PL model** (alpha/Delaunay complex, cubical grid, or kNN/Čech/Rips graph) and define a PL function. PL/discrete Morse criticality is then exactly defined on that complex, but is not automatically smooth criticality of \(f\).
2. **Use persistence/merge trees** to summarize sublevel topology. Persistence diagrams are stable under uniform function perturbations (bottleneck distance \(\le\|f-g\|_\infty\) [9]); merge trees have stable metrics. Stability does not imply every finite bar is a true smooth critical point: short bars are where noise lives.
3. **Assume sampling conditions** for triangulation-based reconstruction or curvature convergence [11]. kNN graphs generally do not satisfy a triangulation theorem; non-uniform density, boundaries, and edges crossing sheets create spurious cycles and extrema.
4. **Treat kNN results as a graph-topological summary, not a theorem about a latent manifold.** The graph is a 1-dimensional complex; lower-star persistence is well-defined and computable, but its relation to a smooth ambient field is heuristic.

Precisely: the lower-star filtration, its persistence diagram, its merge tree, merge counts, and the homology of any acyclic matching are well-defined for \((G,f_0)\). Graph-local minimum/maximum counts are valid for that graph and ordering but are not invariant under changing \(k\), adding edges, or perturbing values; they are not smooth Morse counts.

### 1.5 Counting local minima, maxima, and merge saddles on a kNN graph

Given an undirected graph \(G=(V,E)\) and a scalar \(f:V\to\mathbb{R}\) with no ties (or deterministic tie-breaking):

- **Graph-local minimum:** \(v\) with \(f(v)<f(u)\) for every neighbor \(u\).
- **Graph-local maximum:** \(v\) with \(f(v)>f(u)\) for every neighbor \(u\).
- **Merge saddle (0D persistence death):** an edge \(e=(u,v)\), entering at \(t_e=\max(f(u),f(v))\), that connects two distinct components of the lower-star graph at level \(t_e\). The pair is (birth of younger component, \(t_e\)).
- **Split saddle:** the same on \(-f\) / superlevel sets.
- **Critical value persistence:** death \(-\) birth for a finite pair. Long bars = robust merges; short bars are noise.

Pseudocode (CPU-friendly, \(O(n\log n)\) after sorting; union–find with path compression):

```text
INPUT: graph G=(V,E), scalar f: V -> R
sort V by increasing f
DSU = union-find; birth[v] = None; active = {}
merge_events = []
local_min = [v for v in V if all(f[v] < f[u] for u in N(v))]
local_max = [v for v in V if all(f[v] > f[u] for u in N(v))]
for v in sorted(V):
    make_set(v); birth[root(v)] = f[v]; active.add(root(v))
    for u in N(v) with f[u] < f[v]:        # edge enters at max(f[u],f[v]) = f[v]
        ru, rv = find(u), find(v)
        if ru != rv:
            # younger component is the one with larger birth value
            young, old = (ru,rv) if birth[ru] > birth[rv] else (rv,ru)
            merge_events.append( (birth[young], f[v], edge=(u,v)) )
            union(young, old); birth[newroot] = min(birth[ru], birth[rv])
# finite H0 bars = merge_events; essential bar = global min (if connected)
```

For ties, sort by \((f(v),\text{id})\) so the filtration is simplex-wise valid, and report the tie rule. Process all edges at the same level before declaring a new component (or use the lower-star boundary matrix). Symmetrized kNN graphs have variable degree and are not manifolds; noisy `local_min`/`local_max` counts are dominated by degree and noise, while persistence bars are less brittle.

**Index on a graph.** At a vertex \(v\), the lower link \(Lk^-(v)\) is the set of incident edge-directions along which \(f\) decreases. The PL index is computed from reduced homology of the lower link; at a degree-2 point a local maximum has index 1 and a minimum index 0, but a degree-\(d\) branch vertex with \(m\) descending branches can have index \(m-1\), outside \(\{0,1\}\). Hence graph-local maximum count is not index-2 critical-point count, and saddle-vertex counts depend on degree. There is no Hessian; do not label graph-local maxima as index 2.

---

## 2. Morse theory and the topology of neural networks

### 2.1 What is actually being studied?

The ReLU papers below study \(F_\theta:\mathbb{R}^n\to\mathbb{R}\) on **input space**, not the loss landscape over \(\theta\) and not layer activations. Their motivation is expressivity/topological capacity and decision-boundary topology. They are rigorous about PL Morse theory, but they do **not** provide a ready-made Morse analysis of learned representations or token trajectories.

### 2.2 Verified papers and what they prove/measure

**Morse Neural Networks for Uncertainty Quantification (Dherin et al., 2023) [12].** A *modeling method*, not an analysis of a trained network. A “Morse neural network” is a generative density \(\mu_\theta(x)=K(\phi_\theta(x),a)\), where \(\phi_\theta:\mathcal{X}\to Z\) is a neural map and \(K\) is a “Morse kernel” (\(K(z_1,z_2)=1\) iff \(z_1=z_2\); Gaussian/Laplace/Cauchy kernels). The mode set is \(\phi_\theta^{-1}(a)\), a high-dimensional submanifold, not a point. Fit by KL, it yields an unnormalized density, OOD detector, calibration temperature, gradient-flow sampler, and distance-aware classifier, unifying several OOD/anomaly methods. “Morse” refers to the kernel/nondegeneracy property and submanifold modes, not computing critical points of an existing model. Do not cite it as evidence that trained networks have Morse structure.

**Local and global topological complexity measures of ReLU neural network functions (Grigsby, Lindsey, Masden, 2022) [13].** ReLU networks are finite PL functions. Using PL Morse theory [8], the authors build a **canonical polytopal complex** \(K(F)\) and a deformation retraction \(\mathbb{R}^n\to K(F)\). They define **local H-complexity** of a flat cell \(K\) at a nontransversal threshold \(a\) as \(\operatorname{rank}H_i(F_{\le a},F_{\le a}\setminus K)\) (summed over \(i\)), and **global H-complexity** as the sum over all nontransversal thresholds and flat-cell components. They prove finite-time computability, a probability bound for random ReLU networks to be PL Morse (probability 0 if first hidden width \(n_1\le n\); \(>1/2\) for shallow \(n_1\ge2n+1\); \(\to1\) as \(n_1\to\infty\)), and construct examples with arbitrarily high local complexity. Lesson: ReLU functions are PL, have flat cells where naive Morse nondegeneracy fails, and their topology lives in a complex that can be exponentially large.

**Combinatorial regularity for relatively perfect discrete Morse gradient vector fields of ReLU neural networks (Brooks & Masden, 2024) [14].** Bridges PL and Forman discrete Morse theory on the canonical polyhedral complex \(C(F)\). For a fully connected ReLU network injective on vertices (so edges have a \(\nabla F\)-orientation and \(F\) is PL Morse), Lemma 8 constructs local acyclic pairings on each lower star: regular vertices get a complete pairing; an index-\(k\) PL critical vertex leaves exactly one \(k\)-cell unpaired. Stitching gives a global discrete gradient field \(V\) on \(C(F)_-^*\) that is **relatively perfect**: at each threshold \(\ell\), critical \(i\)-cells in the shell equal \(\operatorname{rank}H_i(|C_\ell|,|C_{\ell'}|)\). There is one critical cell per PL critical vertex, same index, plus one critical 0-cell at \(-\infty\); V-paths are acyclic because \(F\) strictly decreases when leaving a lower star. They also prove that a generic PL Morse \((n,n+1,1)\) ReLU decision boundary is empty, a point, or an \((n-1)\)-sphere. Caveats: injectivity-on-vertices assumption; input-space complex, not weight-space loss; exponentially many vertices; “relatively perfect” preserves every PL critical point rather than canceling pairs.

**On the level sets and invariance of neural tuning landscapes (Wang & Ponce, 2022) [15].** An empirical level-set/Morse-inspired analysis of **tuning landscapes** \(f(\text{image})\) for neurons and CNN units. For 2D maps they track the numbers of circle-like and line-like level-set components as threshold varies; this “topological signature” changes progressively along cortical hierarchy and similarly in CNN units. They hypothesize higher-order units are locally approximable by isotropic radial basis functions but globally have multiple separated peaks, while mid-level units are more anisotropic and connected by “mountain ridges.” Rigorous: level-set topology changes only at critical values, plus empirical measurements. Not rigorous: a finite-sample theorem that every change is a nondegenerate Morse point. Domain is image space, not weight/representation manifold.

**Understanding deep learning using topological dynamical systems, index theory, and homology (Basener, 2022) [16].** Conference-length proof-of-concept: (i) a small simplicial-complex computation of decision-boundary homology for a 2-class ReLU net (single hidden layer, 3 ReLUs); (ii) gradient-flow analysis of class probability \(P_G(x)\) on input space for a single-hidden-layer 256-neuron MNIST net. It observes ten sinks (one per digit), argues by index theory/Poincaré–Hopf that saddles must exist, and reports that sinks/strong attracting manifolds lie in regions unlike actual digits; level sets are 783-dimensional (784 inputs) and can change topology only at critical points. The “ten sinks” and saddle existence are empirical/qualitative, not a certified Morse–Smale decomposition; the topology is of the input-space probability field, not the loss landscape or hidden representations.

**Analysis of the geometric structure of neural networks and neural ODEs via Morse functions (Kuehn & Kuntz, 2024) [17].** Studies input-output maps of finite-depth networks and neural ODEs with scalar output as Morse functions. It proves critical points cannot exist if hidden dimensions are monotonically decreasing or phase-space dimension \(\le\) input dimension; when they exist, regularity is classified by architecture, and outside a Lebesgue-null set of weights every critical point is nondegenerate if the finite-depth graph has no bottleneck (or neural-ODE affine maps are full rank). This underpins universal embedding/approximation statements. Again, the object is the input-output function, not learned representations or loss.

**Topology of deep neural networks (Naitzat, Zhitnikov, Lim, 2020) [18].** Persistent homology of a binary data set \(M=M_a\cup M_b\) through layers of trained networks. Well-trained networks transform complicated data into simple data: Betti numbers nearly always reduce to \(\beta_k=0\) for \(k\ge1\) and \(\beta_0=1\) per class; ReLU reduces Betti numbers faster than tanh (non-homeomorphic vs homeomorphic maps); deep networks spread topological change across layers, shallow networks mostly change geometry and change topology in final layers. This is persistent homology of data representations, not Morse critical-point analysis; it is a key precedent for “topology changes along depth” but does not localize critical layers or indices.

**On characterizing the capacity of neural networks using algebraic topology (Guss & Salakhutdinov, 2018) [19].** Argues that data topological complexity limits the expressive capacity of a network’s decision region, and empirically reports **topological phase transitions** in expressivity at every data-complexity level. This is a verified use of “topological phase transition” for architecture capacity (a sharp change in what topology an architecture can represent), not a training-time topological phase transition. We found no rigorous theorem that LLM training undergoes a Morse-theoretic topological phase transition; grokking/critical-period “transitions” are dynamical, not topological in this strict sense.

**Other verified adjacent work.** Belabbas (2020, arXiv:2001.04264) studies implicit regularization via invariant subspaces of Morse functions/matrix factorization; it is optimization theory, not representation analysis. TDA surveys (e.g. Ballester et al., 2023, arXiv:2312.05840) catalogue architecture, decision-region, representation, and training-dynamics applications but add no Morse-critical-point theorem for LLM trajectories.

---

## 3. Scalar-field topology in representation analysis and training

### 3.1 Persistent homology of activations, optimization, and loss

Three distinct uses of persistence must be kept apart:

- **Persistence of optimization trajectories.** Birdal et al. [27] connect generalization bounds to the **persistent homology dimension** (PHD) of optimization trajectories, a fractal-dimension analogue, and give an algorithm to estimate it at modern network scale. They report that PHD is predictive of generalization error in a variety of settings. This is a property of the weight trajectory (or of the optimization path), not of layer activations.
- **Persistence of loss sublevel sets.** Barannikov et al. [26] define a **loss barcode** and a Topological Obstructions (“TO”) score from the 0-dimensional persistence of loss sublevel sets, intended to quantify how hard it is for gradient descent to escape local minima. They report that loss barcodes decrease with depth and width (fewer topological obstructions) and, in some settings, that the length of minima segments relates to generalization error; experiments include fully connected, convolutional, and transformer architectures. This is the closest verified work to “Morse theory of the loss landscape”: it uses 0D persistence (minima/merge saddles) of sublevel sets, not a full critical-point classification.
- **Persistence of activation spaces over training.** Malhotra et al. [42] track persistent homology of activation point clouds across supervised fine-tuning checkpoints for four transformer LMs (1B–7B) and three alignment objectives (helpful, harmless, mixed). They find most topological reorganization occurs in the earliest training stages, a transient peak in topological activity followed by rapid stabilization, and that different alignment objectives produce distinguishable topological trajectories; instruction-tuned and pretrained models show qualitatively different patterns. This is a training-time analogue of “topology changes along depth,” but the persistence is over checkpoints/activation manifold, not over layers for a single token, and it does not assign Morse indices.

Related training-dynamics evidence is dynamical rather than topological: Achille et al. [24] measure **critical learning periods** and a loss of “information plasticity” using Fisher information; Nanda et al. [25] show that grokking on modular addition is underlain by continuous progress measures (a discrete Fourier/rotation algorithm) despite an apparently sudden generalization transition; Ruppik et al. [34] find that the mean **local intrinsic dimension** of contextual embeddings predicts when training is exhausted, overfitting, and grokking. None of these is a Morse-theoretic critical-point theorem.

### 3.2 “Critical layers” and phase transitions

We did not find a standard definition of “critical layer” in the mechanistic-interpretability literature. The phrase is used loosely for:

- **Load-bearing/causally important layers** (layer pruning, activation patching, layer importance), which is a causal-intervention notion, not a topological one;
- **Layers with an extremum in a scalar geometric profile**, e.g. where intrinsic dimension peaks or anisotropy is highest;
- **Critical learning periods** in training [24];
- **Grokking/phase-transition layers** in training dynamics [25,34].

Two verified per-layer profiles are relevant. Razzhigaev et al. [31] find that in transformer decoders the anisotropy profile is bell-shaped, with the highest anisotropy in middle layers, while encoders are more uniformly anisotropic; they also find intrinsic dimension increases early in training and then compresses toward the end. Viswanathan et al. [33] find prompt-level intrinsic dimension peaks in early-to-middle layers and correlates with next-token uncertainty. These are empirical profiles; they are not Morse-critical points of a layerwise scalar function, and a local extremum in such a profile is only a hypothesis about a “critical layer.” Causal validation (ablation, activation patching, steering) is needed before calling a layer critical.

### 3.3 Loss-landscape topology and mode connectivity

**Mode connectivity.** Garipov et al. [20] discovered that optima of deep-network losses can be connected by simple curves along which train/test accuracy is nearly constant, and introduced Fast Geometric Ensembling to exploit this. Draxler et al. [21] constructed continuous paths between minima on CIFAR-10/100 and found them essentially flat in training and test landscapes, suggesting either large capacity or small structural change between minima; each minimum had at least one vanishing Hessian eigenvalue beyond trivial invariances. Entezari et al. [22] conjectured that, after accounting for permutation invariance of hidden units, SGD solutions have no barrier under linear interpolation, with extensive empirical support and a preliminary theoretical result. Ainsworth et al. [23] (Git Re-Basin) give algorithms to permute hidden units of one model to align with another and merge in weight space; they argue loss landscapes often contain (nearly) a single basin after permutation symmetries, and demonstrate the single-basin phenomenon across architectures.

These results are **loss-landscape-adjacent** to Morse theory but not Morse-critical-point analyses: a flat path between two minima is a statement about the height function along a chosen 1D path, not a complete handle decomposition or Morse–Smale complex of the parameter landscape. “Single basin modulo permutations” is a connectivity statement about sublevel sets at low loss, not a count of saddles. It is compatible with many index-1 saddles that are never sampled, and with high-dimensional flat manifolds of minima (Morse–Bott structure), where critical points are not isolated.

**Topological loss analysis.** Barannikov et al. [26] provide the most quantitative TDA of loss sublevel sets: barcodes of \(L\) over a sampled parameter space or subspace, TO-score, and experiments relating barcode structure to depth/width and generalization. Important caveats: (i) the parameter space is huge and the sampled subspace/slice is low-dimensional; (ii) 0D persistence sees minima and merge saddles, not index-2 saddles; (iii) the loss is often nonsmooth (ReLU) and has flat directions/permutation symmetries; (iv) persistence bars near the noise floor are not robust. Thus “loss landscape topology” claims should specify the sampled subspace, filtration, and stability checks.

**“Topological phase transitions.”** The phrase is verified in at least one specific sense: Guss & Salakhutdinov [19] report topological phase transitions in the *expressive capacity* of architectures as data topological complexity increases—a sharp threshold in which decision-region topology a network can realize. We did not verify a theorem that training itself undergoes a Morse-theoretic topological phase transition (a change in the Morse–Smale complex or critical-point indices of the loss/representation field). Grokking and critical periods are phase transitions in behavior/optimization, not, by themselves, topological ones.

### 3.4 Basin connectivity and sublevel topology

The merge-tree picture of §1.3 is the natural 0D language for basins: local minima are leaves, merge saddles are branch points, and the persistence bar length is the depth of the basin relative to the merge level. Mode connectivity [20–23] shows that many low-loss basins are connected by flat paths; this is a statement that the sublevel set at the relevant loss level is connected (or nearly so) along those paths. It does not imply that the merge tree has a single leaf; rather, the merge saddle may be below the path height, or the path may pass through a high-dimensional flat valley. For a scalar field on a representation space, the analogous statement is: **a merge event at level \(t\) means two components of the sublevel set become one at \(t\); it says nothing about whether the path between the minima stays within a small loss band** unless the scalar is loss and the path is included in the sampled domain. The “basin hierarchy” is exactly the merge tree; the “basin connectivity at level \(t\)” is the number of connected components of the sublevel set at \(t\). Both are computable from the same union–find pass.

---

## 4. Geometry of representations

### 4.1 Linear descriptors: PCA, participation ratio, stable rank, effective rank, anisotropy

Let \(X\in\mathbb{R}^{n\times d}\) be \(n\) layer activations, centered to \(\tilde X=X-\bar x\), with covariance \(C=\tilde X^\top\tilde X/(n-1)\) and eigenvalues \(\lambda_1\ge\cdots\ge\lambda_d\ge0\). Then:

- **PCA explained variance:** \(\mathrm{EVR}_k=\sum_{i\le k}\lambda_i/\sum_i\lambda_i\); components for 90% variance is a linear descriptor, not manifold ID.
- **Participation ratio (PR):** \(\mathrm{PR}=(\sum_i\lambda_i)^2/\sum_i\lambda_i^2\): effective number of equally weighted directions, \(1\le\mathrm{PR}\le\mathrm{rank}(C)\).
- **Stable rank:** \(\mathrm{srank}(A)=\|A\|_F^2/\|A\|_2^2=\sum_i\sigma_i^2/\sigma_1^2\), uncentered and dominated by the top singular value.
- **Effective rank:** with \(p_i=\lambda_i/\sum_j\lambda_j\), \(\mathrm{erank}(C)=\exp(-\sum_i p_i\log p_i)\) [37]. It is an entropy-based dimension, not manifold ID; many small eigenvalues can make it large even for curved low-dimensional data.
- **Anisotropy:** e.g. mean pairwise cosine similarity \(\mathbb{E}_{i\ne j}\langle x_i,x_j\rangle/(\|x_i\|\|x_j\|)\), or top eigenvalue/trace. High anisotropy means a narrow cone and can coexist with high ID; it is sensitive to token frequency and optimization.

All of these are **linear/spectral** summaries. They are cheap, deterministic, and useful in a GUI, but they should be displayed alongside nonlinear intrinsic-dimension estimates and null baselines. Center before PCA/PR/effective rank; state whether you L2-normalize (which changes all scale-sensitive metrics). For layer-to-layer comparisons, use the same centering/normalization convention.

### 4.2 Intrinsic dimension estimators

**TwoNN (Facco et al., 2017) [28].** For each point, let \(r_{i1}\le r_{i2}\) be distances to first and second nearest neighbors and \(\mu_i=r_{i2}/r_{i1}\). Under a locally uniform Poisson process, \(P(\mu)=\mathrm{ID}\,\mu^{-\mathrm{ID}-1}\), so \(\log\mu_i\sim\mathrm{Exp}(\mathrm{ID})\) and \(\widehat{\mathrm{ID}}_{\mathrm{TwoNN}}=n/\sum_i\log\mu_i\). Using two neighbors reduces curvature/density effects but is sensitive to noise, duplicate points, and small \(n\); it is a global estimator at the two-neighbor scale. It is exact for uniformly distributed data and consistent in several non-uniform settings [28], but fails for strongly curved, multi-scale, or locally undersampled data (see also Erba et al., arXiv:1906.07670).

**Levina–Bickel MLE (2004) [29].** For each point, let \(T_j(x_i)\) be its \(j\)-th neighbor distance. For \(k\ge2\), \(\widehat d_k(x_i)=[(k-1)^{-1}\sum_{j=1}^{k-1}\log(T_k(x_i)/T_j(x_i))]^{-1}\), and \(\widehat d_k=n^{-1}\sum_i\widehat d_k(x_i)\). It is local but requires choosing \(k\): small \(k\) has high variance, large \(k\) is biased by curvature/density. Compute \(k\in\{5,10,15,20\}\), show the plateau and per-point IQR.

**Findings in neural representations.**

- Ansuini et al. [30] used TwoNN on CNN layer representations: ID is orders of magnitude smaller than layer width; across layers ID first increases then decreases (“hunchback”); last-hidden-layer ID predicts test accuracy; untrained networks and random-label networks do not show the effect; PCA-based PC-ID was 1–2 orders larger and showed no clear eigenvalue gap, indicating curved rather than flat low-dimensional manifolds.
- Razzhigaev et al. [31]: ID expands early in training and compresses later; decoder anisotropy is bell-shaped across layers (peak in middle), encoders more uniform.
- Godey et al. [32]: anisotropy is not merely a consequence of cross-entropy on long-tailed token distributions; it appears with other objectives and other modalities, hence substantially “inherent” to Transformer training (representation degeneration).
- Viswanathan et al. [33]: prompt-level ID across multiple estimators peaks in early-to-middle layers, increases under token shuffling, correlates with average surprisal/next-token uncertainty, and a linear probe on per-layer ID distinguishes malicious from benign prompts at 90–95% accuracy.
- Ruppik et al. [34]: mean **local** dimension predicts training exhaustion, overfitting, and grokking; reductions tend to accompany and predict later performance gains.
- Robinson et al. [35]: token subspaces in GPT-2, LLEMMA-7B, Mistral-7B are not manifolds but **stratified manifolds**, with significantly negative Ricci curvature on each stratum; dimension and curvature correlate with generative fluency.

**PCA variance vs ID.** A 90%-variance PCA cutoff can be 10–100× larger than TwoNN ID (Ansuini et al. [30]); this is not a contradiction: PCA measures linear variance in the ambient coordinates, while ID measures local manifold degrees of freedom. Conversely, if \(n\) is small (e.g. 50 tokens) and \(d\) is 4096, PCA can explain 90% with a handful of components simply because \(n\ll d\); PR/effective rank are then bounded by \(n-1\) and should not be interpreted as manifold dimension. TwoNN/MLE with \(n=50\) are also very noisy. Always show \(n\), \(d\), and a finite-sample null (e.g. matched-covariance Gaussian with the same \(n,d\)).

### 4.3 Graph Ricci curvature and representation curvature

**Ollivier–Ricci curvature (ORC).** Assign each vertex a probability measure \(\mu_x\) (lazy random walk: mass \(1-\alpha\) at \(x\), \(\alpha/\deg(x)\) on neighbors). The curvature of edge \((x,y)\) is \(\kappa(x,y)=1-W_1(\mu_x,\mu_y)/d(x,y)\), with \(W_1\) the 1-Wasserstein distance. It can be positive (clique-like) or negative (tree-like/bottleneck); the Lin–Lu–Yau variant is a limit-free graph version. ORC needs a transport/min-cost-flow per edge; on a 500–2000-node kNN graph it is feasible on sampled edges, but expensive at LLM scale. Cheaper Forman–Ricci: for an unweighted graph with no 2-cells, \(\mathrm{Ric}_F(e)=2-\deg(u)-\deg(v)\); augmented versions add triangle/2-cell terms. It is degree-sensitive, so compare to degree-preserving nulls.

**Does graph curvature approximate manifold curvature?** van der Hoorn et al. [11] prove ORC of random geometric graphs on a Riemannian manifold converges to Ricci curvature in the continuum limit, but only with a mesoscopic neighborhood definition and suitable geometric graphs. A fixed small-\(k\) kNN graph is not automatically in this regime: degree heterogeneity, boundaries, and non-uniform sampling can produce negative curvature on a flat manifold. Graph ORC is a sampling-dependent proxy, not a Riemannian measurement unless calibrated.

**Representation applications.** Torbati et al. [36] use ORC and Ricci flow to compare human similarity judgments of 2D/3D faces with VGG-Face representations; curvature-aware analysis reveals geometric inconsistencies RSA misses (not an LLM study, but a transferable pipeline). Robinson et al. [35] estimate Ricci scalar curvature of token subspaces and find negative curvature on strata. Both are graph/estimator-based; neither proves a smooth negatively curved representation manifold.

**Hyperbolic representations.** Hyperbolic methods intentionally use negative curvature as an inductive bias for hierarchical/tree-like data: Poincaré embeddings [44] and hyperbolic neural networks [45] map symbols into a Poincaré ball with Möbius-gyrovector layers. These are modeling choices, not evidence that trained Euclidean LLM representations are hyperbolic; measure curvature and compare to Euclidean matched baselines before claiming it.

**Three curvatures, three objects.** Do not confuse:
1. **Hessian curvature** of a loss (eigenvalues of \(\nabla^2 L\)), used in sharpness/generalization;
2. **Graph Ricci/Forman curvature** of a kNN graph on representations;
3. **Trajectory curvature** of a curve \(x_0,\ldots,x_L\) through layer space (e.g. discrete second difference / turning angle), used in straightening work [40,41]. These are different mathematical objects and should get different labels in a GUI.

---

## 5. Representation trajectories across layers and tokens

### 5.1 Residual stream, logit lens, and tuned lens

A decoder Transformer produces a residual stream \(x_\ell\in\mathbb{R}^d\) at each layer \(\ell=0,\ldots,L\) for each token position. The **logit lens** (nostalgebraist, 2020 [39]) applies the final unembedding/readout map to intermediate \(x_\ell\), yielding a vocabulary distribution at every layer. The original observation: intermediate predictions make intuitive sense, gradually converge to the final distribution, and often “lock in” a guess well before the last layer; early layers look like shallow/parts-of-speech guesses, later layers refine them. The lens is partial: other information in \(x_\ell\) is not visible through logits.

The **Tuned Lens** (Belrose et al., 2023 [38]) replaces the naive final-unembedding readout with a learned affine probe per block, trained to predict the final next-token distribution from the hidden state at that block. It is more predictive, reliable, and unbiased than the logit lens across models up to 20B parameters; causal experiments indicate the tuned lens uses features similar to the model itself; the trajectory of latent predictions can be used to detect malicious inputs with high accuracy. The conceptual framing is **iterative inference**: the model refines a prediction layer by layer. In mechanistic terms, the tuned-lens trajectory \(p_\ell\in\Delta^{V}\) (or its logit vector) is a natural scalar/vector-valued object for layer-trajectory analysis; entropy, top-token probability, KL to final, and rank of the final token are natural layerwise scalars \(f(\ell)\).

**LensLapse** (Okada et al., 2026 [43]) is an open-source in-browser logit-lens application for exploring **training dynamics** across public checkpoints (five model families, three multilingual checkpoint suites). Users scrub a slider across training checkpoints and observe per-layer/per-position predictions evolve from frequency bias to factual knowledge; browser-compatible models can be probed locally with no server/API key. It is the closest tool to the interactive GUI envisioned here; it is a visualization/tool paper, not a Morse analysis, and it uses logit lens rather than a discrete Morse pipeline.

### 5.2 Trajectory straightening and curvature

Hosseini & Fedorenko [40] quantify the straightness of a sentence’s neural trajectory across layers using a 1D curvature metric, and report four findings: (i) in trained models curvature decreases from early to deeper layers; (ii) models with better next-word prediction exhibit greater curvature decrease; (iii) model-generated continuations have lower curvature than corpus continuations for the same context; (iv) average curvature correlates with average surprisal in deep layers (straighter → lower surprisal); untrained models do not show these behaviors. The interpretation is that next-token prediction favors representations whose recent trajectory is straight, enabling linear extrapolation.

King et al. [41] sharpen the link to token-level behavior. They define **contextual curvature** as how sharply the representational trajectory bends over recent context, and find across GPT-2 XL and Pythia-2.8B that it correlates with next-token entropy; the relationship emerges during training. Perturbation experiments show selective dependence: manipulating curvature through trajectory-aligned interventions reliably modulates entropy, while geometrically misaligned perturbations do not. Regularizing representations to be straighter during training modestly reduces token-level entropy without degrading validation loss. This is evidence that trajectory curvature is a task-aligned representational feature, not just a descriptive statistic.

Methodological notes: trajectory curvature depends on (a) layer spacing (not uniform computation), (b) norm growth/decay (cosine vs Euclidean), (c) centering (subtract layer mean or initial token), (d) prompt/token selection, (e) whether one uses residual-stream states or logit-lens distributions. Report several normalizations and a null (shuffled layers, random prompt). A “critical layer” in curvature is a local extremum of a smoothed \(f(\ell)\); with only 12–48 layers, local extrema are dominated by noise unless the curve is very smooth or aggregated over many tokens. This is exactly where the graph/scalar-field Morse machinery needs regularization and null baselines.

### 5.3 Persistent homology of representation dynamics

Malhotra et al. [42] track persistent homology of activation spaces across fine-tuning, not along layers for a single token. Their “topological trajectory” is a sequence of persistence summaries over checkpoints; the transient peak and stabilization are aggregate manifold-level changes. The method is complementary to logit-lens trajectories: logit lens reads out prediction distributions, while PH summarizes the shape of the activation cloud. In a GUI, one can compute both: per-layer persistence of the activation cloud (across prompts/tokens at a fixed layer) and per-token trajectories of a scalar readout across layers. These answer different questions.

### 5.4 Is there discrete Morse theory on layer trajectories?

We searched arXiv for combinations of “Morse” with “transformer,” “representation,” “token,” “layer,” and “trajectory,” and for “discrete Morse” with “layer”/“deep learning.” We found no verified paper applying discrete Morse theory (matchings, critical cells, V-paths, gradient vector fields) to a token’s layer trajectory or to residual-stream point clouds. The closest verified work is:
- persistent homology of layer/activation clouds and training checkpoints [42];
- trajectory straightening/curvature [40,41];
- logit-lens/tuned-lens layerwise prediction trajectories [38,39,43];
- discrete Morse theory for scalar fields/point clouds and ReLU functions [3,4,8,14,10];
- discrete Morse/TDA for loss landscapes [26,27].

Any “Morse analysis of layer trajectories” here is therefore a **new proposed construction**, with explicit definitions (graph \(G\), scalar \(f\), lower-star filtration/merge tree, extrema counts) and synthetic validation, not an established result. It is exploratory: a compact summary of where a scalar profile along depth changes branch/merge structure, comparable to logit-lens predictions and causal interventions.

### 5.5 What is a token/layer trajectory, precisely?

For a fixed prompt and token position \(j\), the residual stream gives \(x_{0,j},\ldots,x_{L,j}\in\mathbb{R}^d\). A **scalar trajectory** is \(f_\ell=\phi(x_{\ell,j})\) for a readout \(\phi\): logit-lens entropy, negative log-probability of the correct token, cosine to the final layer, norm, PC1 score, step size, or distance to the prompt’s final representation. A **curve trajectory** is the polyline through \(x_{\ell,j}\); its geometry is summarized by step lengths, turning angles, discrete curvature, straightness, and sublevel persistence. Layer order is a 1D parameter, so \(f(\ell)\) is a scalar field on a path graph with \(L+1\) vertices. Lower-star persistence on a path is trivial (every finite bar is a local min–merge pair; the global min is essential), but extrema counts and merge-tree shape remain descriptive statistics. Smooth \(f(\ell)\) or aggregate across tokens before counting; report sensitivity to smoothing width and depth.

---

## 6. Practical caveats, null baselines, and synthetic tests

### 6.1 Noise and hyperparameter sensitivity

- **Local extrema counts are noise-sensitive.** For noisy \(f\) on a kNN graph, counts grow with \(k\) (higher degree makes extrema rarer) and with noise. Report across \(k\in\{5,10,15,20\}\) and smoothing widths; treat only long persistence bars as candidates.
- **kNN graph construction matters.** Directed kNN symmetrized by union, mutual kNN, Gaussian-weighted, Euclidean vs cosine, per-layer normalization all differ. Union-kNN creates hubs and can connect clusters; mutual kNN reduces hubs but fragments. Default: Euclidean on centered (optionally L2-normalized) activations, \(k=10\)–15, union symmetrization, plus mutual-kNN sensitivity.
- **Scalar field choice matters.** PC1, norm, local density, probe score, logit-lens entropy, Gram-eigenvector score, layer index, distance-to-final are different fields. Morse structure is a property of \((G,f)\), not of data alone. Show at least two scalars.
- **Normalization.** Center for PCA/PR; L2-normalize for cosine/anisotropy; do not standardize coordinates unless intended. For trajectory curvature use cosine or centered Euclidean and report both; norm growth can masquerade as curvature.
- **Small-\(n\) bias.** TwoNN/MLE are unreliable for \(n\) of a few dozen with \(d\gg n\); PR/effective rank are bounded by \(n-1\). Bootstrap prompts/points and compare to a matched-covariance Gaussian.
- **PCA variance ≠ ID.** Use PCA for visualization/linear rank, TwoNN/MLE/local ID for manifold dimension; report both [30].
- **No 2-cells.** Sublevel persistence sees 0D minima/merge saddles; H1 never dies. Filling Rips/alpha adds a scale parameter/higher simplices; state the complex. Do not call graph-local maxima “index-2 critical points.”
- **Stability.** Persistence is stable under uniform function perturbation [9]; merge trees have stable metrics; local-extrema counts are not. Bars shorter than the noise scale should not be interpreted.

### 6.2 Null baselines

1. **Shuffled scalar (permutation null):** permute \(f\) over the same graph; recompute extrema/merge tree/persistence. This preserves the marginal and graph but destroys spatial correlation. Compare counts/bar lengths and get a permutation p-value for long bars.
2. **Matched-covariance Gaussian:** sample \(n\) points from \(\mathcal{N}(\hat\mu,\hat\Sigma)\) and run the same pipeline. This is the linear/smooth-cloud baseline; regularize covariance if \(n<d\).
3. **Untrained/random-label model:** same architecture, random init or labels; trained layer hump/straightening should disappear [30,40].
4. **Degree-preserving/random graph null:** compare ORC/Forman/extrema on a configuration-model or edge-swapped graph; negative ORC on tree-like kNN graphs may just reflect leaves/low degree.
5. **Layer/token shuffle:** shuffle layer order for trajectory curvature, or tokens for representation ID; tests whether order carries structure.
6. **Bootstrap:** resample prompts/tokens; report variability of ID, PR, extrema counts, and bars.

### 6.3 Synthetic tests and expected behavior

| Test | Construction | What to expect |
|---|---|---|
| **Line** | \(n\) points on a line, \(f=x_1\) or PC1 | TwoNN/MLE ID \(\approx1\); graph (path) has 1 local min, 1 local max, no finite H0 merge (one essential component); H1 none. |
| **Circle height** | Points on \(S^1\), \(f=y\) (height) | Smooth Morse: 1 min, 1 max, no saddles. On a kNN cycle: 1 graph-local min, 1 graph-local max, 1 essential H0 class, no finite H0 bars; the cycle-closing edge is a critical 1-cell / births H1 at the max which never dies without 2-cells. This is the cleanest demonstration of smooth-vs-discrete index shift. |
| **Two clusters** | Two well-separated Gaussian blobs, \(f=\) distance to cluster A center or PC1 | Two local minima; if graph has a bridge between clusters, one finite 0D bar (second min born, killed at merge saddle); merge tree has two leaves and one internal merge node. If \(k\) is too large, clusters connect too early and bar shortens; if too small, graph disconnects and no merge appears. |
| **Gaussian noise** | \(n\) points in \(\mathbb{R}^d\), \(f=\) PC1 or norm | Many short persistence bars and noisy local extrema; TwoNN/MLE ID \(\approx d\) (for \(n\gg d\)); background for “structure” claims. |
| **Shuffled \(f\)** | Same graph, permuted \(f\) | Local extrema count jumps toward degree-dependent expectation; few/no long bars; compare to observed. |
| **Matched Gaussian** | Same covariance as data | Linear descriptors (PR/erank) similar, but intrinsic ID higher and no cluster/merge structure; tests whether topology is beyond second-order statistics. |
| **Trained vs untrained** | Same model, random init/random labels | Trained layer ID profile shows expansion/compression or straightening; untrained does not [30,40]. |

For the circle test, note explicitly: the graph-local min/max count matches the smooth count only because the graph is a clean cycle; the number of merge saddles is zero, not one. A naive “local extrema + merge events” count reports 1/1/0, accidentally matching the smooth 1/1/0; the max is not a critical cell in a perfect DGVF. On a branched graph, a degree-4 vertex with two descending branches has lower-link index 1 (saddle-like PL critical point), not a smooth handle index in the same sense.

### 6.4 What can and cannot be claimed

Can claim, with specified \((G,f)\) and stability checks: the number and depth of 0D persistence bars; the merge-tree shape; robust graph-local extrema; differences from null baselines; layerwise trends that replicate across prompts/models/seeds.

Cannot claim from one scalar field on one kNN graph: that the latent manifold has that Morse complex; that graph-local maxima are smooth index-2 critical points; that a “critical layer” is causally important; that an extremum in an ID/anisotropy/curvature profile is a phase transition; that negative ORC implies hyperbolic geometry; that mode connectivity implies a single Morse basin. Causal/interventional evidence (curvature-aligned interventions [41], activation patching, ablations) is required. “Fundamental structure” should be reserved for features surviving changes of \(k\), scalar, normalization, model, task, and null baseline.

---

## 7. Concrete implementation recommendations for a CPU-friendly GUI

### 7.1 Per-layer geometry table (compute for every layer)

For each layer \(\ell\), store: \(n\) (prompts/tokens), ambient \(d\), mean norm, PCA EVR@1/10/50, PC-ID90, participation ratio, effective rank, stable rank, anisotropy (mean cosine), TwoNN ID, Levina–Bickel ID at \(k=5,10,15\) (mean and IQR), number of graph-local minima/maxima, number of merge events, number/length of persistence bars above a threshold, ORC/Forman curvature summary (mean/median, or sampled edges). Display the table with sortable columns and a small sparkline per metric across depth. Because \(n\) may vary by layer only if you subsample, fix the same set of prompts/tokens across layers.

### 7.2 Default pipeline and hyperparameters

1. **Input:** activations \(X_\ell\in\mathbb{R}^{n\times d}\) for a fixed prompt/token set; save raw, centered, and L2-normalized versions (or compute on demand).
2. **PCA:** randomized SVD; keep up to \(\min(50,n-1,d)\) components for plots; report full EVR for 1/10/50 and PC-ID90. For 2D/3D scatter, use PC1–PC2/PC3 with EVR labels.
3. **Linear metrics:** PR and effective rank on centered covariance; stable rank on raw matrix. Do not equate PR with ID.
4. **Intrinsic dimension:** TwoNN on all points (deduplicate exact duplicates; guard zero \(r_{i1}\)); MLE for \(k\in\{5,10,15,20\}\); show mean ± bootstrap CI. If \(n<100\), flag estimates as unstable.
5. **kNN graph:** default \(k=\min(10,\max(3,\lfloor\sqrt n\rfloor))\) if \(n\) small, otherwise \(k=10\) or 15; Euclidean; union symmetrization; same graph used for all scalar fields. Sensitivity tab for \(k=5,10,15,20\) and mutual kNN. For \(n>2000\), use approximate kNN or subsample; for \(n\le2000\), brute force is fast in NumPy.
6. **Scalar fields:** PC1 score (centered), norm, local density (inverse mean distance to k neighbors; log transform), probe score (if labels), logit-lens entropy/KL (if model readout available), and layer index for trajectories. Standardize scalar to [0,1] only for display; keep original values for persistence.
7. **Lower-star Morse panel:** sort by \((f(v),\text{id})\); union–find merge tree; plot local minima/maxima on the 2D PCA scatter (original coordinates projected, not recomputed on PCA); plot dendrogram/merge tree and persistence bars; table with counts and bar lengths. Label “graph-local extrema” and “0D merge events,” not “Morse critical points.”
8. **Trajectory panel:** choose token position; \(f(\ell)\) for \(\ell=0,\ldots,L\) using the same scalar choices; plot \(f(\ell)\), discrete curvature, and smoothed extrema; optionally compute lower-star merge tree on the path graph (it has only O(L) vertices). For logit lens, plot top-1 token/entropy per layer. Aggregate across tokens with mean/median bands; show individual examples.
9. **Curvature panel:** if requested, compute Forman–Ricci per edge (cheap) and ORC on a sampled subset (e.g. 500 edges) or use a transport solver; show histogram and degree-matched null. For trajectory curvature, use discrete turning angle/curvature with cosine-normalized steps and report raw-Euclidean alternative.
10. **Synthetic test tab:** one-click line, circle, two clusters, Gaussian noise, shuffled \(f\), matched covariance; show expected/observed counts. This is essential for user trust and for catching pipeline bugs.

### 7.3 Minimal pseudocode for trajectory analysis

```text
INPUT: residual states X[L+1, n_tokens, d]; scalar phi; token j
f[l] = phi(X[l, j])                     for l = 0..L
# optional smoothing s = moving_average(f, width=3)
local_min = [l for l in 1..L-1 if s[l] < s[l-1] and s[l] < s[l+1]]
local_max = [l for l in 1..L-1 if s[l] > s[l-1] and s[l] > s[l+1]]
# lower-star on path graph 0-1-...-L:
sort layers by s; DSU on path; every union is a merge event
# persistence bars = (birth of younger component, merge level); one essential
# curvature: for normalized steps d_l = normalize(X[l+1]-X[l]),
#   kappa_l = angle(d_{l-1}, d_l) = arccos(<d_{l-1},d_l>)
```

Report \(L\), smoothing width, normalization, and token position. With \(L\approx12\)–48, do not over-interpret single-token extrema; aggregate across many tokens and compare to shuffled-layer null.

### 7.4 CPU budget and UX

- Memory: \(n\le2000\), \(d\le4096\) activations are 8M floats per layer (~64 MB float64); use float32 and process one layer at a time.
- Time: PCA randomized on \(2000\times4096\) is sub-second to seconds; brute kNN is \(O(n^2d)\) (~16M distances) per layer, acceptable in NumPy; TwoNN/MLE are \(O(n^2)\); union–find \(O(n\log n)\); Forman curvature \(O(|E|)\); ORC is the expensive step (limit edges or sample). Cache kNN graphs and scalar fields per layer.
- GUI layout: left = model/layer/prompt/token selector; center = PCA 2D/3D + local extrema overlay; right = persistence barcode/merge tree + numeric table; bottom = trajectory plot and synthetic test buttons; top = caveat banner (“graph-local statistics; not smooth Morse critical points; no 2-cells unless Rips filled”).
- Export: CSV of layer table, JSON of graph/scalar/persistence, PNG/SVG of plots; record all hyperparameters (k, normalization, scalar, smoothing) in the export header.

### 7.5 Caveats to display permanently

Display or tooltip: (i) kNN graph is 1D, no 2-cells; H1 never dies; (ii) local extrema counts are not invariant; (iii) \(f\) is a choice; assertions depend on it; (iv) persistence bars are stable under function perturbation but short bars are noise; (v) TwoNN/MLE assume local uniformity and are biased at small \(n\); (vi) PCA variance ≠ intrinsic dimension; (vii) graph curvature ≠ Riemannian Ricci curvature; (viii) logit-lens/tuned-lens readouts are partial; (ix) a layerwise extremum is a hypothesis, not causal evidence; (x) all results need nulls (shuffle, matched covariance, untrained model).

---

---

## References (verified)

1. Milnor, J. *Morse Theory*. Annals of Mathematics Studies 51, Princeton University Press, 1963. (Standard reference for Morse lemma, handle decomposition, Morse inequalities, gradient flows, Morse–Smale theory.)
2. Forman, R. “Morse Theory for Cell Complexes.” *Advances in Mathematics* 134 (1998) 90–145. DOI: 10.1006/aima.1997.1650.
3. Forman, R. “A User's Guide to Discrete Morse Theory.” *Séminaire Lotharingien de Combinatoire* 48 (2002), Article B48c. URL: https://www.mat.univie.ac.at/~slc/wpapers/s48forman.pdf.
4. Mischaikow, K. and Nanda, V. “Morse Theory for Filtrations and Efficient Computation of Persistent Homology.” *Discrete & Computational Geometry* 50 (2013) 330–353. DOI: 10.1007/s00454-013-9529-6.
5. Edelsbrunner, H., Letscher, D., and Zomorodian, A. “Topological Persistence and Simplification.” *Discrete & Computational Geometry* 28 (2002) 511–533. DOI: 10.1007/s00454-002-2885-2.
6. Carr, H., Snoeyink, J., and Axen, U. “Computing Contour Trees in All Dimensions.” *Computational Geometry* 24(2) (2003) 75–94. DOI: 10.1016/S0925-7721(02)00093-7.
7. Morozov, D. and Weber, G. “Distributed Merge Trees.” *Proceedings of the 18th ACM SIGPLAN Symposium on Principles and Practice of Parallel Programming (PPoPP)*, 2013. DOI: 10.1145/2442516.2442526.
8. Grunert, R., Kühnel, W., and Rote, G. “PL Morse Theory in Low Dimensions.” arXiv:1912.05054 (2019).
9. Cohen-Steiner, D., Edelsbrunner, H., and Harer, J. “Stability of Persistence Diagrams.” *Discrete & Computational Geometry* 37 (2007) 103–120. DOI: 10.1007/s00454-006-1276-5.
10. Abaa, I. and Islambekov, U. “Beyond the Lower-Star Filtration: Alternative Filtration Methods for Persistent Homology.” arXiv:2611.08833 (2026; preprint).
11. van der Hoorn, P., Cunningham, W. J., Lippner, G., Trugenberger, C., and Krioukov, D. “Ollivier–Ricci Curvature Convergence in Random Geometric Graphs.” arXiv:2008.01209 (2020; v2 2021).
12. Dherin, B., Hu, H., Ren, J., Dusenberry, M. W., and Lakshminarayanan, B. “Morse Neural Networks for Uncertainty Quantification.” arXiv:2307.00667 (2023); ICML workshop on Structured Probabilistic Inference & Generative Modeling.
13. Grigsby, J. E., Lindsey, K., and Masden, M. “Local and Global Topological Complexity Measures of ReLU Neural Network Functions.” arXiv:2204.06062 (2022; v2 2024).
14. Brooks, R. and Masden, M. “Combinatorial Regularity for Relatively Perfect Discrete Morse Gradient Vector Fields of ReLU Neural Networks.” arXiv:2412.18005 (2024; v2 2025).
15. Wang, B. and Ponce, C. R. “On the Level Sets and Invariance of Neural Tuning Landscapes.” arXiv:2212.13285 (2022); NeurIPS Workshop on Symmetry and Geometry in Neural Representations, PMLR 197.
16. Basener, B. “Understanding Deep Learning Using Topological Dynamical Systems, Index Theory, and Homology.” arXiv:2208.12562 (2022).
17. Kuehn, C. and Kuntz, S.-V. “Analysis of the Geometric Structure of Neural Networks and Neural ODEs via Morse Functions.” arXiv:2405.09351 (2024; v4 2026).
18. Naitzat, G., Zhitnikov, A., and Lim, L.-H. “Topology of Deep Neural Networks.” *Journal of Machine Learning Research* 21(184) (2020) 1–40. arXiv:2004.06093; JMLR page: https://jmlr.org/papers/v21/20-345.html.
19. Guss, W. H. and Salakhutdinov, R. “On Characterizing the Capacity of Neural Networks Using Algebraic Topology.” arXiv:1802.04443 (2018).
20. Garipov, T., Izmailov, P., Podoprikhin, D., Vetrov, D., and Wilson, A. G. “Loss Surfaces, Mode Connectivity, and Fast Ensembling of DNNs.” arXiv:1802.10026 (2018); NeurIPS 2018.
21. Draxler, F., Veschgini, K., Salmhofer, M., and Hamprecht, F. A. “Essentially No Barriers in Neural Network Energy Landscape.” arXiv:1803.00885 (2018; v5 2019); ICML 2018.
22. Entezari, R., Sedghi, H., Saukh, O., and Neyshabur, B. “The Role of Permutation Invariance in Linear Mode Connectivity of Neural Networks.” arXiv:2110.06296 (2021; v2 2022); ICLR 2022.
23. Ainsworth, S. K., Hayase, J., and Srinivasa, S. “Git Re-Basin: Merging Models modulo Permutation Symmetries.” arXiv:2209.04836 (2022; v6 2023); ICLR 2023.
24. Achille, A., Rovere, M., and Soatto, S. “Critical Learning Periods in Deep Neural Networks.” arXiv:1711.08856 (2017; v3 2019).
25. Nanda, N., Chan, L., Lieberum, T., Smith, J., and Steinhardt, J. “Progress Measures for Grokking via Mechanistic Interpretability.” arXiv:2301.05217 (2023); ICLR 2023.
26. Barannikov, S., Voronkova, D., Mironenko, A., Trofimov, I., Korotin, A., Sotnikov, G., and Burnaev, E. “Loss Barcode: A Topological Measure of Escapability in Loss Landscapes.” arXiv:2012.15834 (2020; v3 2026).
27. Birdal, T., Lou, A., Guibas, L., and Şimşekli, U. “Intrinsic Dimension, Persistent Homology and Generalization in Neural Networks.” arXiv:2111.13171 (2021); NeurIPS 2021.
28. Facco, E., d'Errico, M., Rodriguez, A., and Laio, A. “Estimating the Intrinsic Dimension of Datasets by a Minimal Neighborhood Information.” *Scientific Reports* 7 (2017) 12140. DOI: 10.1038/s41598-017-11873-y; arXiv:1803.06992.
29. Levina, E. and Bickel, P. J. “Maximum Likelihood Estimation of Intrinsic Dimension.” *Advances in Neural Information Processing Systems (NIPS)* 17 (2004) 777–784.
30. Ansuini, A., Laio, A., Macke, J. H., and Zoccolan, D. “Intrinsic Dimension of Data Representations in Deep Neural Networks.” arXiv:1905.12784 (2019); NeurIPS 2019.
31. Razzhigaev, A., Mikhalchuk, M., Goncharova, E., Oseledets, I., Dimitrov, D., and Kuznetsov, A. “The Shape of Learning: Anisotropy and Intrinsic Dimensions in Transformer-Based Models.” arXiv:2311.05928 (2023; v2 2024).
32. Godey, N., de la Clergerie, É., and Sagot, B. “Anisotropy Is Inherent to Self-Attention in Transformers.” arXiv:2401.12143 (2024).
33. Viswanathan, K., Gardinazzi, Y., Panerai, G., Cazzaniga, A., and Biagetti, M. “The Intrinsic Dimension of Prompts in Internal Representations of Large Language Models.” arXiv:2501.10573 (2025; v2 2026).
34. Ruppik, B. M., von Rohrscheidt, J., van Niekerk, C., Heck, M., Vukovic, R., Feng, S., Lin, H.-c., Lubis, N., Rieck, B., Zibrowius, M., et al. “Less Is More: Local Intrinsic Dimensions of Contextual Language Models.” arXiv:2506.01034 (2025; v2 2025).
35. Robinson, M., Dey, S., and Sweet, S. “The Structure of the Token Space for Large Language Models.” arXiv:2410.08993 (2024).
36. Torbati, N., Gaebler, M., Hofmann, S. M., and Scherf, N. “Geometry Matters: Insights from Ollivier Ricci Curvature and Ricci Flow into Representational Alignment.” arXiv:2501.00919 (2025; v2 2025).
37. Roy, O. and Vetterli, M. “The Effective Rank: A Measure of Effective Dimensionality.” *Proceedings of the 15th European Signal Processing Conference (EUSIPCO)*, 2007, pp. 606–610.
38. Belrose, N., Ostrovsky, I., McKinney, L., Furman, Z., Smith, L., Halawi, D., Biderman, S., and Steinhardt, J. “Eliciting Latent Predictions from Transformers with the Tuned Lens.” arXiv:2303.08112 (2023; v6 2025).
39. nostalgebraist. “Interpreting GPT: The Logit Lens.” LessWrong, 31 August 2020. URL: https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens.
40. Hosseini, E. A. and Fedorenko, E. “Large Language Models Implicitly Learn to Straighten Neural Sentence Trajectories to Construct a Predictive Representation of Natural Language.” arXiv:2311.04930 (2023).
41. King, J., Fedorenko, E., and Hosseini, E. A. “Representational Curvature Modulates Behavioral Uncertainty in Large Language Models.” arXiv:2604.23985 (2026; preprint).
42. Malhotra, N., Ambadkar, J., Gupta, A., Kasivel, K., Schwarz, A., Ferry, K., and Monod, A. “Tracking Representation Dynamics in Large Language Models with Persistent Homology.” arXiv:2606.19542 (2026; preprint).
43. Okada, T., Sakai, Y., and Watanabe, T. “LensLapse: In-Browser Logit Lens for Interactive Exploration of Language Model Training Dynamics.” arXiv:2611.41539 (2026; preprint).
44. Nickel, M. and Kiela, D. “Poincaré Embeddings for Learning Hierarchical Representations.” arXiv:1705.08039 (2017); NeurIPS 2017.
45. Ganea, O.-E., Bécigneul, G., and Hofmann, T. “Hyperbolic Neural Networks.” arXiv:1805.09112 (2018); NeurIPS 2018.
