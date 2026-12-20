# Formal Theory for Approximate Homomorphisms Between Internal Neural Representations and World Transition Systems

**Research memo for the mechanistic-interpretability GUI project**  
Date: 2026-12-20. Scope: formal definitions, testable conditions, algorithms, and caveats. This is a literature report only; no application code is included.

---

## Executive summary

1. **The right primitive is a transition-system homomorphism, not a correlation.** A world is a controlled transition system \(W=(S,A,T,O)\) (deterministic, nondeterministic, or probabilistic); a model is \(M=(X,A,f,g)\), where \(X\) is an internal representation space (e.g., residual-stream activations), \(f_a:X\to X\) is the model's action-conditioned transition, and \(g\) is a readout. A decoder \(h:X\to S\) is an exact homomorphism when \(h(f_a(x))=T_a(h(x))\) and \(g(x)=O(h(x))\) on reachable states. This is a commuting-square condition; approximate versions replace equality by a bounded defect [14, 42, 48].
2. **Direction matters.** If an encoding \(e:S\to X\) is surjective and \(e\circ T_a=f_a\circ e\), then \(M\) is a homomorphic image/quotient of \(W\) (the model coarsens the world). If a decoder \(h:X\to S\) is surjective and \(h\circ f_a=T_a\circ h\), then \(W\) is a quotient of \(M\) (the model refines or covers the world). An approximate embedding is a pair \(e,h\) with \(h\circ e\approx\mathrm{id}_S\), \(e\) injective on relevant states, and small transition/output defects. These are different hypotheses with different tests; the slogan "the model is a quotient of the world" is ambiguous unless the map and its direction are specified.
3. **Exact behavioral equivalence is too weak and exact state equality too strong.** Myhill-Nerode/behavioral equivalence identifies states by all future observation sequences [37]; bisimulation adds matching of transitions and is strictly stronger for nondeterministic/probabilistic systems [27, 34]; coalgebra makes this a finality/coinduction theorem [42]. Approximate homomorphism error should therefore be measured both *internally* (one-step defect, fiber/kernel invariance, group-law/commutator residuals, non-collapse) and *externally* (rollout error, output agreement, behavioral/bisimulation metrics, intervention accuracy).
4. **Group structure is a special, highly testable case.** If the action set is a group \(G\) and the model implements linear operators \(A_g\), exact equivariance requires a representation \(A_gA_h=A_{gh}\), \(A_e=I\), \(A_g^{-1}=A_{g^{-1}}\). For \(G=\mathbb Z_p\) addition, this means \(A_bA_a\approx A_{a+b}\), \(A_0\approx I\), \(A_a^p\approx I\), and zero commutator. Representation theory explains why Fourier features and 2D circular subspaces appear and gives the exact gauge freedom: intertwiners between irreducibles are scalar/isomorphisms (Schur), and for real \(\mathbb Z_p\)-representations non-real characters pair into 2D rotation blocks [36, 18, 51, 13].
5. **Identifiability is always up to gauge.** Unsupervised nonlinear disentanglement is impossible without inductive biases [31]; with auxiliary variables nonlinear ICA recovers latents up to permutation/scaling [24, 22]; discriminative representations are linearly identifiable up to a linear transformation [40]; some deep generative models are identifiable without auxiliary information only under strong structural assumptions [25]. Changing gauge \(h\mapsto Ph\) conjugates action operators \(A_g\mapsto PA_gP^{-1}\); normalized group-law and commutator residuals are conjugation-invariant, raw norms are not. Probes identify only an orbit; interventions, known action labels, counterfactual pairs, and equivariance constraints can reduce the gauge (e.g., [16, 17, 38, 39]). The practical pipeline is spelled out in Section 7: decode, fit action operators, test one-step/fiber/group-law/commutator residuals, rollout, causal validation, baselines, and episode-level statistics.

### Verification notes

- **Verified arXiv IDs/titles.** The following requested IDs resolve as stated: 2406.03689 (Vafa et al., "Evaluating the World Model Implicit in a Generative Model") [48]; 2402.15332 (Gavranović et al., "Position: Categorical Deep Learning is an Algebraic Theory of All Architectures") [15]; 2106.07032 (Shiebler et al., "Category Theory in Machine Learning") [46]; 1906.11583 (Beckers et al., "Approximate Causal Abstraction") [2]; 2301.04709 (Geiger et al., "Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability") [16]; 2303.02536 (DAS) [17]; 2311.03658 (Park et al., linear representation hypothesis/causal inner product) [38]; 2406.01506 (Park et al., categorical/hierarchical concepts) [39]; 2405.14860 ("Not All Language Model Features Are One-Dimensionally Linear") [13]; 2301.05217 (Nanda et al.) [36]; 2301.02679 (Gromov) [18]; 2306.17844 (Zhong et al., "Clock and Pizza") [51]; 1602.07576 (Cohen & Welling) [7]; 2207.12067 (Keurti et al., Homomorphism AutoEncoder) [23]; 2210.10749 (Liu et al., "Transformers Learn Shortcuts to Automata") [30]; 2402.11004 (Edelman et al., ICL Markov chains) [11]; 2503.02854 (Li et al., state tracking) [29]; 2310.16028 (Zhou et al., length generalization) [52]; 2306.00802 (Bietti et al., "Birth of a Transformer") [4]; 2212.07677 (von Oswald et al., ICL by gradient descent) [49]; 2102.12086 (Brunton et al., "Modern Koopman Theory") [5].
- **Corrections.** (a) The Khemakhem et al. paper is titled "Variational Autoencoders and Nonlinear ICA: A Unifying Framework" (arXiv:1907.04809; AISTATS 2020), not "Pursuit of..." [24]. (b) Doshi et al. arXiv:2310.13061 is "To grok or not to grok: Disentangling generalization and memorization on corrupted algorithmic datasets"; arXiv:2406.03495 is "Grokking Modular Polynomials." "Grokking modular arithmetic" is Gromov, arXiv:2301.02679 [18]. (c) Hewitt & Manning's paper is "A Structural Probe for Finding Syntax in Word Representations" (NAACL 2019, DOI 10.18653/v1/N19-1419) [19]. (d) Engels et al. is "...One-Dimensionally Linear" [13]. (e) Kivva et al. is arXiv:2206.10044 / NeurIPS 2022 [25].
- **Not verified; do not cite as papers.** We did not verify a paper titled "Bisimulation metrics are optimal value functions"; the closest verified result is Calo et al., "Bisimulation Metrics are Optimal Transport Distances, and Can Be Computed Efficiently" (NeurIPS 2024) [6], plus Ferns et al. [14]. We did not verify standalone papers titled "Neural networks as functors" or "Atlas of loops" (closest: [15, 46, 45]), nor a dedicated "Transformers learn group multiplication" paper (relevant verified evidence: [36, 18, 51, 30, 29, 11]). "Causal inner product" is a construction inside [38]; "latent saliency" is used here as an operational term, not a verified canonical title.

---

## 1. Formal structures: transition systems, behavior, coalgebra, and categories

### 1.1 World and model as transition systems

Let \(A\) be a finite action alphabet and \(Y\) an observation/output set. A deterministic controlled **Moore machine** is
\[
W=(S,A,T,O),\qquad T:S\times A\to S,\quad O:S\to Y,
\]
with \(T_a(s):=T(s,a)\). A **Mealy machine** outputs on transitions, \(O:S\times A\to Y\) [33, 35]. A **labeled transition system (LTS)** is \((S,A,\to)\) with \(\to\subseteq S\times A\times S\), possibly nondeterministic [34]. A probabilistic/MDP world adds kernels \(P(s'\mid s,a)\), \(O(y\mid s)\); a **POMDP** has belief state \(b\in\Delta(S)\) as the sufficient Markov state. Thus the "world state" in \(W\) may be a belief or history-augmented state, which matters for non-Markov environments.

A model is
\[
M=(X,A,f,g),\qquad f:X\times A\to X,\quad g:X\to Y
\]
(or \(g:X\times A\to Y\) for a Mealy readout). Here \(X\) is the representation space: for a transformer, \(x\) could be the residual stream at a chosen layer/token position, a subspace, or a learned probe feature; \(f_a\) is the model's induced next-representation map, which may be estimated or exact depending on the architecture and readout. The **decoder** is \(h:X\to S\); the **encoder** is \(e:S\to X\). A homomorphism from \(W\) to \(M\) is an encoding \(e\) satisfying
\[
e(T_a(s))=f_a(e(s)),\qquad g(e(s))=O(s) \tag{1}
\]
for all \(s,a\). A homomorphism from \(M\) to \(W\) is a decoding \(h\) satisfying
\[
h(f_a(x))=T_a(h(x)),\qquad g(x)=O(h(x)) \tag{2}
\]
for all reachable \(x,a\). Equation (2) is a **commuting square**:
\[
\begin{array}{ccc}
X & \xrightarrow{f_a} & X\\
\downarrow h & & \downarrow h\\
S & \xrightarrow{T_a} & S
\end{array}
\qquad h\circ f_a = T_a\circ h .
\]
Equation (1) is the same square with \(e\) pointing upward. In categorical language, a transition system is a coalgebra for a behavior functor \(F\); a homomorphism is a map \(h\) with \(\gamma'\circ h=F(h)\circ\gamma\), i.e., a naturality square [42].

### 1.2 Behavioral equivalence, Myhill-Nerode, bisimulation

**Behavioral/trace equivalence.** For a deterministic Moore machine, \(s\sim_{\mathrm{beh}}s'\) iff for every action word \(w=a_1\cdots a_n\),
\[
O(T_w(s))=O(T_w(s')),\qquad T_w:=T_{a_n}\circ\cdots\circ T_{a_1}. \tag{3}
\]
For a Mealy machine, compare output words along \(w\). For a DFA with accepting set \(F\), the **Myhill-Nerode theorem** states that the right congruence
\[
x\equiv_L y \iff \forall z\in A^*,\; xz\in L \Leftrightarrow yz\in L \tag{4}
\]
has finite index iff \(L\) is regular, and its classes are the states of the minimal DFA [37]. Minimal automaton states are behavioral equivalence classes of prefixes; a larger automaton mapping onto the minimal one is a quotient. Vafa et al. use Myhill-Nerode-style indistinguishability to evaluate the implicit world model of a generative model on deterministic finite automata, finding models that pass existing diagnostics yet have incoherent implicit automata [48]. Behavioral equivalence is the *weakest* natural notion: same input-output traces, regardless of internal transition structure.

**Bisimulation.** A binary relation \(R\subseteq S\times S\) is a bisimulation if \(sRt\) implies
\[
O(s)=O(t)\quad\text{and}\quad \forall a\in A,\ \forall s'\ (s\xrightarrow{a}s'\Rightarrow \exists t'\ t\xrightarrow{a}t'\ \&\ s'Rt'),
\]
with the symmetric condition for \(t\to t'\) [34]. For deterministic complete machines, bisimulation coincides with behavioral equivalence; for nondeterministic and probabilistic systems it is strictly finer. **Probabilistic bisimulation** (Larsen & Skou) replaces existential successor matching by equality of probabilities into each equivalence class: for an equivalence relation \(R\), \(sRt\) implies for all \(a\) and all \(R\)-classes \(C\),
\[
\sum_{s'\in C}P(s'\mid s,a)=\sum_{s'\in C}P(s'\mid t,a). \tag{5}
\]
Equivalently, there is a coupling of the two next-state distributions supported on \(R\) [27]. This is a **bisimulation**, not mere distributional similarity; it is compositional under parallel composition and testing.

**Behavioral/bisimulation metrics.** For finite MDPs, Ferns, Panangaden, and Precup define a bisimulation metric as a greatest fixed point of a Bellman-like operator combining immediate reward/output discrepancy with a Kantorovich/Wasserstein distance between next-state distributions, discounted by \(\gamma\); it satisfies \(d(s,t)=0\) iff \(s,t\) are bisimilar (under standard conditions), and bounds differences in value functions [14]. Desharnais et al. develop metrics for labeled Markov processes with the same Kantorovich fixed-point structure [8]. Calo et al. show that bisimulation metrics are optimal-transport distances and can be computed efficiently [6]. The practical message: **do not test only whether decoded states match; test whether transition distributions over equivalence classes match**. For deterministic worlds, the metric reduces to a behavioral discrepancy over action words; for probabilistic worlds, use Wasserstein/TV on successor distributions, not differences of means.

**Simulation.** A simulation is an asymmetric preorder: \(s\) simulates \(t\) if every transition of \(t\) is matched by a transition of \(s\) to a simulating state [34]. Bisimulation is symmetric simulation. Simulation is the right notion when one only needs "the model can realize every world behavior" (one-sided refinement), while bisimulation is needed for "the model and world are behaviorally interchangeable." This distinction is directly relevant to quotient-versus-embedding hypotheses: a quotient map gives a surjective homomorphism; an embedding gives an injective homomorphism; a simulation need not be either.

### 1.3 Coalgebra and the categorical core

Let \(F:\mathbf{Set}\to\mathbf{Set}\) be a functor. An \(F\)-**coalgebra** is a pair \((S,\gamma)\) with \(\gamma:S\to F(S)\). A coalgebra homomorphism \(h:(S,\gamma)\to(S',\gamma')\) satisfies
\[
\gamma'\circ h = F(h)\circ\gamma \tag{6}
\]
[42]. Examples:
- Deterministic Moore machine: \(F(S)=Y\times S^A\); \(\gamma(s)=(O(s),(T_a(s))_{a\in A})\).
- Mealy machine: \(F(S)=(Y\times S)^A\).
- LTS: \(F(S)=\mathcal P(A\times S)\) (with the covariant powerset functor).
- Probabilistic/Labeled Markov: \(F(S)=\mathcal D(A\times S)\) (the distribution functor).

For finitary functors, the **final coalgebra** exists; the unique map from any coalgebra to it identifies behaviorally equivalent states (its kernel is behavioral equivalence). Bisimulation is the largest relation arising as the span of two coalgebra homomorphisms; **coinduction** proves behavioral properties by exhibiting a bisimulation [42]. Myhill-Nerode minimization is finality for \(F(S)=2\times S^A\); the minimal DFA is the final coalgebra. Coalgebra is thus the natural home for "the model is a quotient of the world": a homomorphism to the final coalgebra is the canonical behavioral quotient.

### 1.4 Category theory: functors, natural transformations, Yoneda, monads/algebras

**Functors and natural transformations.** A functor \(F:\mathbf C\to\mathbf D\) assigns objects and morphisms with \(F(g\circ f)=F(g)\circ F(f)\) and \(F(\mathrm{id}_X)=\mathrm{id}_{F(X)}\). A natural transformation \(\eta:F\Rightarrow G\) is a family \(\eta_X:F(X)\to G(X)\) such that for every \(f:X\to Y\),
\[
\eta_Y\circ F(f)=G(f)\circ \eta_X \tag{7}
\]
[45]. Compare (7) with (2): a homomorphism of transition systems is exactly a naturality square between behavior functors. A **group action** is a functor from the one-object groupoid of \(G\) to \(\mathbf{Set}\) or \(\mathbf{Vec}\); an equivariant map is a natural transformation (an intertwiner in the linear case). This gives a precise bridge between representational equivariance and transition-system homomorphism.

**Yoneda.** For a functor \(F:\mathbf C\to\mathbf{Set}\), the Yoneda lemma gives a natural bijection
\[
\mathrm{Nat}(\mathrm{Hom}_{\mathbf C}(X,-),F)\cong F(X), \tag{8}
\]
natural in \(X\) (and the contravariant version uses \(\mathrm{Hom}(-,X)\)) [45]. Informally: an object is determined by the functor of probes/morphisms out of it; maps out of an object classify its "behavior" against all contexts. This is the categorical counterpart of the Myhill-Nerode principle that a state is determined by all future experiments. It also explains why a representation can be identified only up to the automorphisms that preserve all probes: the probe functor determines the object only up to isomorphism, not up to a chosen coordinate system.

**Monads, algebras, and architecture.** A monad \((T,\eta,\mu)\) encodes an algebraic theory/effectful computation; an Eilenberg-Moore algebra \((X,a:TX\to X)\) satisfies \(a\circ\eta_X=\mathrm{id}_X\) and \(a\circ\mu_X=a\circ T a\). Initial algebras model syntax; final coalgebras model behavior. "Categorical deep learning" uses monads, parametric maps, and algebras to specify architectural constraints separately from implementations [15, 46]. These frameworks provide a language for *imposing* and *composing* homomorphism/equivariance constraints; they do not by themselves provide statistical tests for approximate homomorphism, which still require the metrics below.

### 1.5 Quotient vs. embedding vs. approximate embedding: what is testable?

Let \(W=(S,A,T,O)\), \(M=(X,A,f,g)\).

| Hypothesis | Map condition | Intended meaning | What to test |
|---|---|---|---|
| **\(M\) is a quotient/homomorphic image of \(W\)** | Encoding \(e:S\to X\) surjective (on reachable model states), \(eT_a=f_ae\), \(g e=O\) | Model state is a coarse-grained function of world state; many world states merge | \(x\) is predictable from \(s\) (encoding probe/conditional entropy); well-definedness on \(e\)-fibers; transition/output commutation; no world state maps to inconsistent model states |
| **\(W\) is a quotient of \(M\)** | Decoder \(h:X\to S\) surjective, \(hf_a=T_ah\), \(gh=O\) | Model has extra distinctions/latents; world state is a function of model state | \(s\) predictable from \(x\) (decoding probe); fiber invariance \(h(x)=h(x')\Rightarrow h(f_ax)=h(f_ax')\); rollout/output agreement |
| **Approximate embedding of \(W\) into \(M\)** | \(e:S\to X\), \(h:X\to S\), \(h\circ e\approx\mathrm{id}_S\); \(eT_a\approx f_ae\); \(e\) injective (separation margin) | Model refines world and preserves its structure, possibly with extra state | cycle consistency \(h(e(s))\approx s\); injectivity/non-collapse (rank/separation/probe accuracy); transition defect; output defect |
| **Approximate isomorphism on reachable set** | both \(h\circ e\approx\mathrm{id}_S\) and \(e\circ h\approx\mathrm{id}_X\) (reachable) | Model and world are equivalent up to small error and extra unreachable states | both directions of cycle consistency; rollout stability; rank/conditioning; no collapse |

The key subtlety: if \(e:S\twoheadrightarrow X\) is surjective and homomorphic, then \(M\) is literally a quotient of \(W\): world states in the same fiber \(e^{-1}(x)\) must be behaviorally indistinguishable (or the quotient must be nondeterministic/stochastic). If instead \(h:X\twoheadrightarrow S\) is the surjective homomorphism, then \(W\) is a quotient of \(M\), and the model may contain extra latent variables invisible to the decoded world state. A model can satisfy the second without the first, or approximate both. **Testing only \(h\) cannot tell you which direction holds**; you also need tests of whether \(x\) is a function of \(s\) and whether \(h\) loses behaviorally relevant information. Also, a **trivial quotient** always exists and a **trivial representation** \(A_a=I\) satisfies all group laws; therefore quotient tests need non-collapse/behavioral separation, and group-law tests need action separation/faithfulness and world-output agreement.

---

## 2. Approximate homomorphism error metrics

### 2.1 One-step transition and output defects

For a decoder \(h:X\to S\), define the one-step defect
\[
D_1(h)=\mathbb E_{(x,a)\sim\mu}\big[\mathrm d_S\big(h(f_a(x)),\,T_a(h(x))\big)\big], \tag{9}
\]
and the output defect
\[
D_O(h)=\mathbb E_{x\sim\mu}\big[\mathrm d_Y\big(g(x),O(h(x))\big)\big]. \tag{10}
\]
Here \(\mu\) is the reachable-state/action distribution; \(\mathrm d_S,\mathrm d_Y\) can be Euclidean, Hamming, tree distance, or a task metric. For a linear decoder \(h(x)=Hx\) and linear world transitions \(T_a(s)=B_as\), (9) becomes the **intertwiner defect**
\[
D_1(H)=\mathbb E\|Hf_a(x)-B_aHx\| \quad\text{or}\quad \|HA_a-B_aH\|_F \tag{11}
\]
when \(f_a(x)=A_ax\). Report mean, max/high quantile, and per-action/per-state breakdowns: a low mean can hide rare catastrophic failures; a low max can be dominated by outliers.

For probabilistic transitions, replace (9) by a discrepancy between the pushforward \(h_\#P(\cdot\mid x,a)\) and \(P(\cdot\mid h(x),a)\):
\[
D_1^{\mathrm{prob}}(h)=\mathbb E_{x,a}\,W_1\!\left(h_\#P(\cdot\mid x,a),\,P(\cdot\mid h(x),a)\right) \tag{12}
\]
or total variation / KL; this is the one-step version of bisimulation distance [14, 8]. Means are insufficient: matching only the mean next state can conceal different successor distributions (a probabilistic analog of behavioral equivalence vs. state matching).

**Fiber/kernel invariance.** A necessary condition for \(h\) to descend to a well-defined quotient is
\[
h(x)=h(x')\ \Longrightarrow\ \mathrm d_S\big(h(f_a(x)),h(f_a(x'))\big)\le \varepsilon_{\mathrm{fib}} \quad \forall a. \tag{13}
\]
For linear \(h(x)=Hx\), this is equivalent to invariance of \(\ker H\) under every \(A_a\):
\[
H A_a (I-H^+H)=0 \quad\text{(or approximately small)}, \tag{14}
\]
where \(H^+\) is the pseudoinverse and \(I-H^+H\) projects onto \(\ker H\). If (13) fails, the same decoded state can lead to different decoded futures; then \(h\) is not a state abstraction, and a rollout computed by applying \(T_a\) to \(h(x)\) will diverge from the model's actual future. This is one of the most diagnostic and underused tests: it directly tests whether the decoding is *functionally well-defined*, not merely predictive.

**Injectivity/non-collapse.** If \(h\) collapses states that are behaviorally distinct, it cannot be an embedding; it can only be a coarse quotient. Tests: decoding accuracy/\(R^2\), rank/condition number of \(H\), minimum pairwise separation among distinct task states, linear-probe accuracy, and **behavioral separation**: for pairs with \(s\not\sim_{\mathrm{beh}}s'\), the decoded futures must differ. If \(h\) maps two behaviorally distinct states to the same point, the quotient is too coarse; report this as **over-collapse**. Conversely, if \(h\) is injective but transitions are noisy, report **transition defect** separately from **decodability**. "Probe accuracy high" does not imply "homomorphism": a probe can decode state while its induced action operator fails fiber invariance or commutation.

### 2.2 Multi-step rollout error and Lipschitz bounds

Suppose the decoded dynamics satisfy the one-step error model
\[
h(f_{a_t}(x_t)) = T_{a_t}(h(x_t)) + \eta_t,\qquad \|\eta_t\|\le \varepsilon \tag{15}
\]
on the reachable set, and each world action \(T_a\) is \(L\)-Lipschitz (uniformly in \(a\)): \(\|T_a(s)-T_a(s')\|\le L\|s-s'\|\). Induction gives
\[
\left\|h(f_{a_n}\circ\cdots\circ f_{a_1}(x))-T_{a_n}\circ\cdots\circ T_{a_1}(h(x))\right\|
\le \varepsilon\sum_{k=0}^{n-1}L^k
= \begin{cases}
\varepsilon n, & L=1,\\
\varepsilon\frac{L^n-1}{L-1}, & L\neq 1.
\end{cases} \tag{16}
\]
Thus: if \(L<1\), one-step error gives a uniform rollout bound; if \(L=1\), error grows at most linearly; if \(L>1\), it can grow exponentially. If the defect is in representation space with \(\|f_a(x)-F_a(x)\|\le\delta\) and \(h\) is \(L_h\)-Lipschitz, the same telescoping gives \(\varepsilon=L_h\delta\). A model with small one-step defect can still have large rollout error if \(L>1\), errors are correlated, or rollouts leave the validated manifold. Estimate \(L\) empirically per action and report the bound alongside the observed rollout curve; if the observed error exceeds it, the one-step assumptions are violated.

For probabilistic dynamics, use a Wasserstein/behavioral metric: if kernels are \(\gamma\)-contractive in \(W_1\), rollout error is bounded by \(\varepsilon/(1-\gamma)\) (or the finite-horizon version), the same fixed-point logic as bisimulation metrics [14, 8].

### 2.3 Linear action operators, commutators, and group laws

Suppose the model's induced action on a linear representation is \(x\mapsto A_ax\), \(A_a\in\mathbb R^{d\times d}\). Exactness relative to a linear world action \(B_a\) is \(HA_a=B_aH\) (intertwiner; if \(H=I\), \(A_a=B_a\)). Internal algebraic consistency asks whether \(\{A_a\}\) itself is a representation:
\[
A_e=I,\qquad A_a^{-1}=A_{a^{-1}},\qquad A_bA_a=A_{ba} \tag{17}
\]
(where the order reflects applying \(a\) then \(b\); conventions must be fixed; for abelian groups order is irrelevant). For an abelian group, this implies
\[
[A_a,A_b]:=A_aA_b-A_bA_a=0. \tag{18}
\]
Normalized residuals:
\[
r_{\mathrm{law}}=\frac{\mathbb E_{a,b}\|A_bA_a-A_{ba}\|_F}{\mathbb E_{a,b}\|A_{ba}\|_F+\epsilon},\quad
r_{\mathrm{id}}=\frac{\|A_e-I\|_F}{\sqrt d},\quad
r_{\mathrm{ord}}=\frac{\|A_a^{|a|}-I\|_F}{\sqrt d},\quad
r_{\mathrm{comm}}=\frac{\mathbb E_{a,b}\|[A_a,A_b]\|_F}{\mathbb E_{a,b}\|A_aA_b\|_F+\epsilon}. \tag{19}
\]
For a cyclic group generated by \(g\), all operators are powers of one generator: \(A_{g^k}=A_g^k\). Fit only \(A_g\), then test \(A_g^k\approx A_{g^k}\), \(A_g^{|G|}\approx I\); this reduces variance and gives a strong held-out-action test. For \(\mathbb Z_p\) addition, \(g=1\), \(T_a(s)=s+a\), so \(A_a\approx A_1^a\), \(A_0\approx I\), \(A_1^p\approx I\). For modular multiplication on \(\mathbb Z_p\), \(0\) is absorbing and nonzero elements form \(\mathbb Z_p^\times\) (order \(p-1\)): do not test \(A_0\approx I\); the identity action is \(a=1\), and \(A_0\) is absorbing. Specify monoid vs. group structure before choosing tests.

**Gauge invariance of these residuals.** Under a change of latent basis \(P\in GL(d)\), \(A_a\mapsto PA_aP^{-1}\). Then \(A_bA_a-A_{ba}\mapsto P(A_bA_a-A_{ba})P^{-1}\), so \(r_{\mathrm{law}}=0\) (or the relative residual with compatible norms) is invariant; \(A_e-I\) and \(A_a^{|a|}-I\) transform by conjugation; commutators transform by conjugation. Raw Frobenius norms are not invariant unless \(P\) is orthogonal; normalize by the relevant operator norm or use Procrustes alignment before comparing across models. The zero/nonzero pattern and normalized residuals are the gauge-invariant objects.

**Trivial/faithful controls.** \(A_a=I\) for all \(a\) satisfies (17)–(18) trivially; \(A_a=0\) may satisfy some product laws but fails \(A_e=I\). Therefore always test **action separation/faithfulness**: \(\|A_a-A_b\|>0\) for \(a\ne b\), and/or output/behavioral differences between actions. For a cyclic group, also test that the generator has order exactly \(|G|\) (not a smaller divisor), e.g., \(A_1^k\not\approx I\) for \(k<p\) and \(A_1^p\approx I\). For \(\mathbb Z_p\), eigenvalues should be \(p\)-th roots of unity (or 1 for trivial subrepresentations); for real representations, non-real eigenvalues occur in conjugate pairs, giving 2D rotation blocks.

### 2.4 Bisimulation/behavioral/simulation metrics as approximate homomorphism measures

Bisimulation metrics provide a principled quantitative relaxation of (5). In deterministic settings, a behavioral metric can be defined by
\[
d_{\mathrm{beh}}(s,s')=\sup_{w\in A^*}\mathrm d_Y\big(O(T_w(s)),O(T_w(s'))\big) \tag{20}
\]
(possibly discounted/truncated by horizon). It is a pseudometric; \(d_{\mathrm{beh}}=0\) is behavioral equivalence. Bisimulation metrics for MDPs take the form of a greatest fixed point involving reward/output distance and Wasserstein distance between successor distributions [14]. For probabilistic processes, the Kantorovich metric on distributions yields a behavioral pseudometric with the same fixed-point characterization [8]. Calo et al. connect these metrics to optimal transport and give efficient computation [6].

Use them to (i) compare decoded and true states, (ii) compare model and world transition kernels, and (iii) define an **approximate quotient**: if \(d_{\mathrm{bis}}(x,x')\le\epsilon\), merging \(x,x'\) is \(\epsilon\)-safe. For finite deterministic systems, behavioral equivalence classes are computable; otherwise sample action words/rollouts with bootstrap CIs. One-step state error and behavioral distance differ: a model can predict the mean next state well yet have high behavioral distance under rare diagnostic action words; a coarse quotient can have high state error but zero behavioral distance. Choose the metric that matches the claim (quotient vs. embedding vs. behavioral equivalence).

### 2.5 Causal abstraction, approximate causal abstraction, causal consistency, and IIA

The causal-abstraction literature gives the intervention-sensitive analog of homomorphism. A **structural causal model (SCM)** has exogenous variables, structural equations, and interventions; a high-level SCM \(M_H\) abstracts a low-level SCM \(M_L\) via a map \(\tau\) preserving interventions and their effects. **Causal consistency** (Rubenstein et al.) formalizes agreement on all intervention distributions via exact transformations; it covers marginalization, aggregation, and time-series reductions [41]. **Causal abstraction** generalizes this to arbitrary mechanism transformations and unifies activation/path patching, mediation, scrubbing, circuit analysis, steering, and distributed alignment [16]. **Approximate causal abstraction** (Beckers et al.) relaxes exact preservation to bounded discrepancy and extends to probabilistic causal models [2]. Conceptually, exact causal abstraction is a **homomorphism/quotient of SCMs** in the intervention category; approximate causal abstraction is its \(\epsilon\)-relaxation. It is stronger than behavioral equivalence because it quantifies over *interventions*, not just observed traces, and is the right target for "the model uses the decoded variable causally."

**Interchange intervention accuracy (IIA).** For a candidate alignment between high-level variables and low-level representations (e.g., a subspace or set of coordinates), an interchange intervention sets the low-level representation to a counterfactual value and checks whether the model's output matches the high-level counterfactual. IIA is the fraction (or expected score) of held-out counterfactual queries on which the aligned low-level intervention reproduces the high-level intervention:
\[
\mathrm{IIA}=\mathbb E_{q}\big[\mathbb 1\{\mathrm{out}_{M_L}^{\,\text{interchange}}(q)=\mathrm{out}_{M_H}^{\,\text{intervene}}(q)\}\big]. \tag{21}
\]
**Distributed alignment search (DAS)** learns an orthogonal alignment/subspace by gradient descent rather than brute-force search, allowing distributed/overlapping representations [17]. Exact causal abstraction demands consistency across all interventions; approximate causal abstraction allows IIA \(<1\) with bounded error; **causal consistency** is the exact SCM-level relation. Report held-out IIA against random/orthogonal subspaces of the same dimension; high train/low held-out IIA indicates overfit alignment, not a causal homomorphism.

### 2.6 The linear representation hypothesis and nonlinear/multidimensional codes

The **linear representation hypothesis** says high-level concepts are linear directions/vectors. Park et al. formalize it in output/input spaces using counterfactuals, connect it to linear probing and steering, and introduce a **causal inner product** (non-Euclidean, respecting language structure) unifying probe and steering constructions; geometry/inner product is part of the theory [38]. The follow-up extends this to categorical concepts as polytopes and hierarchical concept structure, with 900+ WordNet concepts [39]. Two cautions: "linear" is relative to a chosen inner product/coordinates, and not all features are one-dimensional. Engels et al. define irreducible multi-dimensional features and find circular features (days of the week, months of the year) used in modular-arithmetic tasks [13]. These are real 2D rotation/cyclic-group representations; a 1D probe misses them, while a 2D subspace/Fourier representation reveals them. Run homomorphism tests in multiple coordinate systems (raw, probed, learned subspaces, Fourier/EDMD lifts, causal alignments); a negative raw-coordinate group-law result may reflect a nonlinear/multi-dimensional code, not absence of group structure.

---

## 3. Group/equivariance/representation theory for learned structure

### 3.1 Representations, intertwiners, Schur's lemma, and Fourier analysis

A (linear) **representation** of a group \(G\) on a vector space \(V\) is a homomorphism \(\rho:G\to GL(V)\), i.e., \(\rho(gh)=\rho(g)\rho(h)\), \(\rho(e)=I\). A \(G\)-equivariant linear map \(T:V\to W\) between representations \(\rho_V,\rho_W\) is an **intertwiner**:
\[
T\rho_V(g)=\rho_W(g)T \quad \forall g\in G. \tag{22}
\]
Equivariance of a nonlinear map is \(h(A_gx)=\rho(g)h(x)\); for linear \(h\), this is (22). **Schur's lemma**: for irreducible \(\rho_V,\rho_W\) over \(\mathbb C\), any intertwiner is zero or an isomorphism; if \(V=W\) is irreducible, every intertwiner is scalar. Thus the commutant of an irreducible is \(\mathbb C\) (or \(\mathbb R/\mathbb H\) by type), and a reducible representation decomposes into isotypic components; intertwiners are scalar on irreducible blocks and arbitrary on multiplicity spaces. Changing basis within isomorphic copies/multiplicities leaves all group-equivariant predictions unchanged—the representation-theoretic content of "probes identify only up to gauge."

For a finite abelian group such as \(\mathbb Z_p\), all complex irreducible representations are 1D characters \(\chi_k(a)=e^{2\pi i ka/p}\), \(k=0,\ldots,p-1\). The **discrete Fourier transform** diagonalizes translations:
\[
\hat f(k)=\sum_{a\in\mathbb Z_p}f(a)e^{-2\pi i ka/p},\qquad \widehat{f(\cdot+a)}(k)=e^{2\pi i ka/p}\hat f(k). \tag{23}
\]
Over \(\mathbb R\), a non-real character pairs with its conjugate, so a real representation decomposes into a trivial 1D block plus 2D rotation blocks of angle \(2\pi k/p\) (pairing \(k\) and \(p-k\)). This explains 2D circular/Fourier features in modular arithmetic [36, 18, 51, 13]. The DFT is the canonical decomposition into irreducibles, turning translation into phase rotation.

**Equivariant networks.** G-CNNs replace translation convolution with group convolution over a group \(G\) (discrete translations, reflections, rotations), obtaining weight sharing and increased expressive capacity without increasing parameters [7]. A G-convolution is an equivariant linear map built from intertwiners; the architecture enforces (22) by construction. Equivariance is a strong inductive bias, but it is only as good as the specified group and action; a model can be equivariant to a *learned approximate* group action without being equivariant to the true world group, and vice versa.

### 3.2 Homomorphism autoencoders and learned group structure

Keurti et al. propose a **Homomorphism AutoEncoder (HAE)**: an autoencoder with a learned group representation on its latent space, trained by an equivariance-derived loss enforcing a homomorphism between observed transitions and latent group actions, without prior group knowledge or action restrictions. It learns an action group representation and improves action-sequence prediction [23]. This is the closest direct precedent for "learning a homomorphism from observed transitions": encoder/decoder and action operators are trained jointly with the group law as regularizer. Schmidt et al. learn equivariant embeddings and a group representation from pairs \((y,g\cdot y)\) for unlabeled finite group actions [43]. Both suggest group-law residuals can be *training* signals—then evaluate on held-out actions/transitions.

### 3.3 Grokking modular arithmetic and the diversity of learned algorithms

The modular-arithmetic literature is the best-controlled testbed for group-structured representations. Nanda et al. reverse-engineer small transformers trained on modular addition: the learned algorithm uses discrete Fourier transforms and trigonometric identities to convert addition into rotation about a circle; they define progress measures and split training into memorization, circuit formation, and cleanup [36]. Gromov shows two-layer fully connected networks with MSE loss learn modular arithmetic with grokking, gives analytic weight expressions/feature maps determined by the task, and finds the same feature maps under gradient descent/AdamW [18]. Doshi et al. study corrupted labels: networks can memorize corrupted examples and still generalize; memorizing neurons can be identified/pruned, and weight decay/dropout/BatchNorm change whether neurons learn generalizing representations [9]. Doshi et al. extend analytic solutions to modular multiplication and multi-term modular addition and combine expert solutions for modular polynomials [10]. This supports the idea that the learned representation often forms a (approximate) Fourier/cyclic-group representation, but it also shows that the *algorithm* is task- and regularization-dependent.

The **Clock and Pizza** paper is a crucial caution: small hyperparameter/initialization changes induce qualitatively different modular-addition algorithms—"Clock" (Fourier), a less intuitive "Pizza," or parallel implementations [51]. A single-seed group-law test can mislead: one seed may implement a group representation, another a different (possibly non-group) procedure. Train multiple seeds, classify the algorithm (spectral analysis/progress measures/ablations), then test the homomorphism hypothesis; report per-seed distributions. Also, Fourier features are nonlinear in the input integer, so fit linear action operators in an appropriate feature/lifted space, not only raw activations.

### 3.4 Transformers: automata shortcuts, state tracking, ICL, and algorithmic structure

**Automata shortcuts.** Liu et al. show a low-depth transformer can represent any finite-state automaton by hierarchically reparameterizing recurrent dynamics; \(O(\log T)\)-depth polynomial-size shortcut solutions exist, and \(O(1)\)-depth simulators are common (Krohn-Rhodes/circuit complexity). Learned shortcuts are brittle [30]. A transformer may compute the correct final state without step-by-step internal transitions commuting with the world action at every layer; intermediate-layer one-step homomorphism tests can fail even when final outputs are correct. Test multiple layers/intermediate states and compare to the shortcut (direct-output) baseline.

**State tracking/group composition.** Li et al. study LMs trained/fine-tuned to compose permutations (order of objects after swaps), whose algebraic structure is the symmetric group. They find two mechanisms: an associative scan, and permutation-parity pruning followed by associative scan; the former generalizes better and intermediate tasks can steer between them [29]. Models can implement group-structured but *partial* invariants (parity) rather than the full action. Test the full group law and lower-dimensional/quotient invariants; a parity model passes the sign homomorphism \(S_n\to\{\pm1\}\) but fails injective/full-state tests.

**In-context learning.** Edelman et al. show transformers learn in-context transition structure from a prior over Markov chains via statistical induction heads [11]; von Oswald et al. show in-context gradient descent on linear regression [49]; Bietti et al. distinguish n-gram/memorization from in-context mechanisms [4]. A model's in-context "transition operator" may therefore be an algorithm (gradient descent, induction head, lookup), not a fixed homomorphism: test stability across contexts and group laws rather than assuming one operator. Zhou et al. characterize when transformers learn true algorithms (e.g., RASP-style) vs. shortcuts under length generalization [52]. Use length/OOD rollout and held-out action composition to distinguish a transition-system homomorphism from a shortcut.

### 3.5 Identifiability of group actions and equivariant embeddings

Given only observations and action labels, \(h\) and \(A_g\) are identifiable at best up to **conjugacy**: if \(h'=Ph\), then \(A'_g=PA_gP^{-1}\) gives the same predictions. Homomorphism autoencoders and contrastive equivariant methods reduce ambiguity by enforcing the group law and using paired observations [23, 43]. For a completely reducible representation, \(P\) may mix only isomorphic irreducibles; on multiplicity spaces, arbitrary \(GL(m)\) remains unless orthogonality, sparsity, known coordinates, or interventions fix it. If the model uses a real \(\mathbb Z_p\) representation, each non-real frequency block is a 2D rotation; the commuting gauge on one block is a complex scalar (rotation+dilation), so scale and rotation are unidentifiable without a metric/normalization. Orthogonal Procrustes fixes rotation/scale; action labels and known generator order fix the representation up to block permutation/multiplicity mixing. This is why probes identify only up to linear/orthogonal maps and why causal interventions/auxiliary variables matter [24, 40, 41, 16, 17].

## 4. Identifiability, disentanglement, and gauge

**Nonlinear ICA and its limits.** Without auxiliary information, nonlinear ICA is generally non-identifiable: Hyvärinen & Pajunen show existence/uniqueness fails in the nonlinear mixing case [22]. Locatello et al. prove that unsupervised disentangled representation learning is fundamentally impossible without inductive biases on models and data, and their 12,000-model study finds no method reliably identifies well-disentangled models without supervision [31]. Khemakhem et al. restore identifiability by conditioning a factorized prior on an auxiliary variable \(u\) (class label, time, action, etc.); the true joint distribution over observed and latent variables is then identifiable up to simple transformations (permutation and componentwise scaling) under suitable assumptions, with VAEs as a unifying framework [24]. Kivva et al. prove identifiability of a broad class of deep latent-variable decoders without auxiliary information, but only for specific architectures/assumptions (mixture priors, ReLU/leaky-ReLU, universal approximation, an identifiability hierarchy); this is not a blanket guarantee for arbitrary learned activations [25]. Roeder et al. show that a large family of discriminative representation models is identifiable **in function space up to a linear indeterminacy** [40]. The practical conclusion: a probe/decoder identifies an orbit, not a unique coordinate system. Claiming unique "world coordinates" is generally unjustified; claiming a quotient/behavioral equivalence or an action representation up to conjugacy is defensible.

**Gauge and how to reduce it.** Let \(h'=Ph\) for \(P\in GL(d)\). Predictions, probes, and transition defects are preserved when \(A'_g=PA_gP^{-1}\) and \(B'_g=PB_gP^{-1}\); the gauge is the centralizer of the representation on irreducible blocks (Schur: scalars; multiplicity spaces: \(GL(m)\)). If one restricts to an isometry/normalized representation, the gauge shrinks to the orthogonal group \(O(d)\) (or \(SO(d)\), depending on orientation); affine decoders add a translation. Standard alignment methods fix a representative: CCA finds linear maps maximizing correlation [21]; orthogonal Procrustes finds \(R=\arg\min_{R^\top R=I}\|XR-Y\|_F\) via SVD [44]. Neither creates identifiability of the underlying causal variables; they only choose a canonical gauge. **Interventions and auxiliary labels** break gauge because they impose known counterfactual structure: action labels impose equivariance \(A_g\); counterfactual pairs impose a concept direction/causal inner product [38]; interchange interventions identify a causally used subspace [16, 17]; augmentation/auxiliary-variable assumptions restrict the mixing class [24]. For the GUI, report results in a fixed canonical gauge (Procrustes to a reference, or orthogonalized probes) and report gauge-invariant residuals (group law, commutator, cycle consistency, behavioral distance) separately from gauge-dependent norms. Also test **non-collapse**: a gauge that maps everything to a low-dimensional point can make many residuals look small; rank, separation, and output/behavioral tests are mandatory.

---

## 5. Extraction/decoding algorithms with theory

### 5.1 Probes, contrast directions, CCA, Procrustes, invariant subspaces

- **Ridge/linear probes.** With activations \(X\in\mathbb R^{n\times d}\) and targets \(Y\in\mathbb R^{n\times k}\), fit ridge \(\hat W=(X^\top X+\lambda I)^{-1}X^\top Y\) [20] (or logistic/MLP for discrete states); evaluate with episode-blocked CV. Report \(R^2\)/balanced accuracy, calibration, probe capacity, and random-label/permuted-target controls. Linear classifier probes are the classic diagnostic [1]; structural probes are linear projections trained so squared distances between word representations match tree distances, i.e., a probe can target *structure* not labels [19].
- **Diff-in-means / contrastive directions.** For counterfactual pairs \((x^+,x^-)\), \(d=\bar x^+-\bar x^-\) (optionally normalized) is the simplest linear binary concept and the basis of steering vectors. Park et al. construct probes/steering vectors under the causal inner product, which respects the covariance/geometry of representation space [38]. "Latent saliency" can be operationalized as \(|\langle d,x\rangle|\) or a contrastive attribution; it is an analysis statistic, not an identified causal variable.
- **CCA.** Finds \(u,v\) maximizing \(\mathrm{corr}(Xu,Yv)\): shared linear information, not transition structure. Use as an alignment baseline, then test whether CCA directions are invariant under \(A_g\) and commute with transitions; shared state can give high CCA without homomorphism.
- **Orthogonal Procrustes.** Align latent spaces with \(R=UV^\top\) from the SVD \(X^\top Y=U\Sigma V^\top\); residual \(\|XR-Y\|_F/\|Y\|_F\) measures gauge mismatch. Fit probes/operators separately; compare group-law/commutator residuals after alignment and report cycle consistency \(h_{BA}h_{AB}\approx\mathrm{id}\).
- **Invariant/isotypic subspaces.** For finite \(A_g\), the Reynolds operator \(P_{\mathrm{inv}}=\frac1{|G|}\sum_g A_g\) projects onto invariants; character projectors (with the usual normalization) project onto isotypic components. For \(\mathbb Z_p\), the DFT of \(A_1\) decomposes into characters/2D rotation blocks. Extract the subspace first, fit \(A_g\) there, test group laws blockwise; for approximate actions, report reconstruction error versus random subspaces.

### 5.2 Fitting action operators: ridge, Procrustes, DMD/EDMD, Koopman

For each action \(a\), collect pairs \((x_t,x_{t+1})\) with \(x_{t+1}\approx f_a(x_t)\) (from teacher-forced trajectories or controlled interventions). With column vectors, fit \(A_a\in\mathbb R^{d\times d}\) by ridge:
\[
\hat A_a=\arg\min_A\sum_t\|x_{t+1}-Ax_t\|^2+\lambda\|A\|_F^2
= X'X^\top(XX^\top+\lambda I)^{-1}, \tag{24}
\]
where columns of \(X\) are \(x_t\) and columns of \(X'\) are \(x_{t+1}\). If the model's latent is only approximately linear, fit in a learned/lifted feature space \(\psi(x)\) (random Fourier features, polynomials, decoded state, SAE features) or fit a nonlinear operator. For a cyclic group, fit only the generator \(A_g\) and test \(A_g^k\) against held-out actions; for a nonabelian group, fit generators and test defining relations/words. For orthogonal/permutation actions, project \(\hat A_a\) onto \(O(d)\)/permutation matrices via Procrustes before group-law tests, but report both projected and unprojected residuals.

**DMD/EDMD as principled linear-operator fitting.** Given snapshot pairs, **dynamic mode decomposition (DMD)** approximates the best-fit linear operator \(A\approx X'X^+\) (pseudoinverse), with SVD \(X=U\Sigma V^\top\) and reduced \(A_r=U^\top X'V\Sigma^{-1}\); its eigenvalues/eigenvectors approximate Koopman modes [26, 47, 50]. **Extended DMD (EDMD)** applies the same fit in a dictionary \(\psi(x)\): \(K_\psi=\Psi' \Psi^+\) approximates the Koopman operator \(U_a\varphi(x)=\varphi(f_a(x))\) on observables [50]. **Deep Koopman** learns a nonlinear encoder/decoder and linear dynamics in the latent space [32]. For action-conditioned world models, fit \(A_a\) or \(K_a\) per action and test:
\[
K_bK_a\approx K_{ba},\quad K_e\approx I,\quad [K_a,K_b]\approx0\ \text{(abelian)},\quad \text{eigenvalues on unit circle for periodic/cyclic dynamics}. \tag{25}
\]
Why this is principled: if the decoded state (or a chosen observable) lies in a finite-dimensional invariant subspace of the Koopman operator, DMD/EDMD recovers the exact action operator on that subspace, and group-law/commutator residuals directly test whether the learned dynamics is a representation. For \(\mathbb Z_p\) addition, the generator's Koopman operator has eigenvalues \(\chi_k(1)=e^{2\pi ik/p}\); the Fourier basis is the eigenbasis, and 2D real rotation blocks explain circular features [36, 18, 51, 13].

**Limits.** Koopman operators are linear but generally infinite-dimensional; finite dictionaries/truncations may not be invariant, so DMD/EDMD residuals conflate nonlinearity, projection error, and model error [5]. Finite samples/noise cause spectral pollution/unstable eigenvalues; non-normal operators show transient growth; continuous spectra and observability issues (modes invisible in chosen observables) can make dynamics unidentifiable [5]. Deep Koopman can overfit and is gauge-nonunique; validate on held-out trajectories/OOD horizons. Action-conditioned DMD can mix actions with noisy labels; compare to nonlinear/MLP transition models. Low DMD residual alone is not a homomorphism without fiber invariance, non-collapse, and rollout.

**Causal extraction.** Use interchange/activation patching/DAS on a chosen subspace and measure IIA/output effect [16, 17]; compare to random subspaces of equal dimension and orthogonal rotations, on held-out counterfactuals and across layers. Gradient-learned DAS alignments can overfit; report held-out IIA and cross-seed stability.

---

## 6. Tests and statistics

**Data splits.** Split by **episode/trajectory/seed**, not individual transitions (within-episode transitions are autocorrelated). Use held-out trajectories, initial states, action values, compositional held-out action pairs/words, and OOD rollout horizons. For probes, use nested CV (fit probe/operators on train folds; evaluate on held-out episodes); avoid selecting the best layer on test data. Each seed is an independent unit; episodes within seed are clustered.

**Baselines.** Compare to (i) **identity** (\(T_a(s)=s\)); (ii) **mean state** (empirical/action-conditioned mean next state); (iii) **time-shift/persistence** (copy previous observation/state); (iv) **linear from last token** (last-token hidden state to next state; strong for transformers); (v) **bigram** (transition counts/conditional distribution from previous symbol/action). For group laws, also compare to trivial \(A_a=I\) and random orthogonal/random-spectrum operators; for rollout, compare at each horizon. A homomorphism claim requires beating these baselines on held-out/compositional data, not just training transitions.

**Skill scores.** Raw accuracy/MSE is hard to interpret because trivial baselines can be strong. Use a **skill score** relative to a reference forecast:
\[
\mathrm{SS}=1-\frac{L_{\mathrm{model}}}{L_{\mathrm{ref}}},\qquad
\mathrm{BSS}=1-\frac{\mathrm{BS}_{\mathrm{model}}}{\mathrm{BS}_{\mathrm{ref}}}, \tag{26}
\]
where \(L\) is MSE/MAE (or a proper score) and \(\mathrm{BS}\) is the Brier score for probabilistic predictions. \(\mathrm{SS}=0\) is the baseline, \(1\) is perfect, negative is worse than baseline. For accuracy, \((a-a_{\mathrm{ref}})/(1-a_{\mathrm{ref}})\) is the analogous skill score when \(a_{\mathrm{ref}}<1\). Report both raw accuracy/error and skill score, the reference used, and calibration for probabilistic outputs. A high raw accuracy with near-zero skill (because the baseline is already high) is weak evidence.

**Nulls and controls.** (i) **Permutation null**: permute action labels within episodes or shuffle trajectory blocks; refit the probe/operators and recompute the statistic; use the \(+1\) correction \(p=(1+\#\{T_{\pi}\ge T_{\mathrm{obs}}\})/(B+1)\) to avoid zero p-values. For time series, use block/cyclic permutations that preserve autocorrelation. (ii) **Random-direction/subspace control**: compare the fitted decoder/action subspace to random orthonormal subspaces of the same dimension; for operator tests, compare to random orthogonal matrices with the same singular spectrum. (iii) **Permuted-target probe**: train the probe on shuffled states to estimate probe capacity. (iv) **Sign/reflection and scale controls** for gauge: test whether residuals are invariant under orthogonal conjugation and whether they fail under random conjugation/nonlinear warps.

**Bootstrap and effective sample size.** Resample **episodes** (cluster bootstrap [12]) with \(B\ge1000\); compute percentile or BCa CIs for each metric and for paired differences vs. baselines. For multi-seed experiments, use a two-stage/hierarchical bootstrap (seeds, then episodes). The effective sample size is the number of independent episodes/trajectories, not the number of transitions/tokens; for autocorrelated sequences of length \(T\), \(\mathrm{ESS}\approx N/(1+2\sum_{k\ge1}\rho_k)\), and block bootstrap length should exceed the autocorrelation time. Report \(N_{\mathrm{episodes}}\), seeds, and horizon distribution.

**Multiple comparisons and layerwise FDR.** Testing many layers, heads, actions, subspaces, and seeds inflates false positives. Pre-register primary hypotheses (e.g., a specific layer range and the generator/group-law test); use **Benjamini-Hochberg FDR** [3] across the family of tests (per layer/action/subspace) and report \(q\)-values; or use a permutation max-statistic for family-wise error. Do not select the layer with the smallest residual and then test on the same data: split data for layer selection vs. inference, or use nested CV. Report effect sizes and CIs alongside q-values; a q-value is not an effect size.

---

## 7. Recommendations for the GUI

### 7.1 Formal objects and test card

Define \(W=(S,A,T,O)\) from the task (state \(s\), action \(a\), transition \(T_a\), observation \(O\); for POMDP, \(S\) is the belief/history state) and \(M=(X,A,f,g)\) from the chosen activation/layer (state \(x\), action-conditioned transition \(f_a\), readout \(g\)). Fit decoder \(h:X\to S\) and encoder \(e:S\to X\) (probes/MLPs; linear when justified). Report the following card, with episode-level CIs and controls:

| Test | Definition | Pass/fail signal | Control |
|---|---|---|---|
| Decode/non-collapse | \(h(x)\approx s\); \(R^2\)/accuracy; rank/separation of \(H\) | High decode **and** separates behaviorally distinct states | Permuted targets; random subspace; compare to trivial/mean |
| One-step defect | \(D_1\) (9), \(D_O\) (10), per action/state | Near baseline; small max/quantile, not just mean | Identity, mean, time-shift, last-token linear, bigram |
| Fiber invariance | (13)–(14): same decode \(\Rightarrow\) same decoded future | Small \(\varepsilon_{\mathrm{fib}}\) for all actions | Random pairs with same/unequal decode; random subspace |
| Group law/commutator | (17)–(19): \(A_bA_a\approx A_{ba}\), \(A_e\approx I\), \(A_a^p\approx I\), \([A_a,A_b]\approx0\) | Small normalized residuals; nontrivial/faithful; action separation | Trivial \(A_a=I\); random orthogonal/permuted actions; held-out actions |
| Rollout | (16): decoded rollout vs. true for \(n=1,\dots,H\); empirical Lipschitz \(L\) | Error within bound; sublinear/low at horizon; no divergence | Baselines at each horizon; OOD horizons |
| Behavioral/bisimulation | \(d_{\mathrm{beh}}\) (20) / bisimulation metric (14,8,6) | Small distance; zero iff behaviorally equivalent | Random state pairs; mean-prediction baseline |
| Causal IIA | (21): interchange/DAS on held-out counterfactuals | High held-out IIA; causal effect | Random/orthogonal subspace of same dim; permuted counterfactuals |
| Cross-model cycle consistency | \(h_{BA}h_{AB}\approx\mathrm{id}\), \(A^{(B)}_g\approx h_{BA}A^{(A)}_gh_{AB}\) | Small cycle residual; nonzero rank | Identity/mean map; random alignment; Procrustes-only baseline |

### 7.2 Algorithms to implement

1. **Ridge/MLP decoder** with episode-blocked CV; \(R^2\), balanced accuracy, calibration, rank, separation.
2. **Action operators**: ridge (24) per action; cyclic generator \(A_1\) with powers; DMD/EDMD (25) in raw/lifted/decoded spaces; Procrustes projection for orthogonal/permutation actions.
3. **Algebra tests**: \(A_bA_a\approx A_{a+b}\), \(A_0\approx I\), \(A_a^p\approx I\), \(A_bA_a-A_{ab}\), \([A_a,A_b]\); eigenvalues on unit circle; DFT/character decomposition; Reynolds/character projectors.
4. **Fiber/kernel invariance** (13)–(14) and non-collapse/action-faithfulness.
5. **Rollout** with empirical Lipschitz and horizon curves; OOD horizons and held-out action compositions.
6. **Causal tests**: interchange/patching/DAS; held-out IIA; random-subspace controls.
7. **Cross-model cycle consistency**: Procrustes/ridge maps between models/seeds; test commutation after alignment; report rank/non-collapse.
8. **Baselines/statistics**: identity, mean, time-shift, last-token linear, bigram; permutation/random-subspace nulls; episode bootstrap; BH-FDR; skill scores.

### 7.3 Synthetic tests

- **\(\mathbb Z_p\) modular addition** (\(p\) prime, e.g., \(5,7,11\)): world state \(s\in\mathbb Z_p\), action \(a\) with \(T_a(s)=s+a\). Train/obtain a grokked MLP/transformer; decode \(s\) from activations (probe); fit \(A_a\) by ridge/DMD (raw and Fourier/EDMD-lifted). Test \(A_bA_a\approx A_{a+b}\), \(A_0\approx I\), \(A_a^p\approx I\), \(A_bA_a-A_{ab}\approx0\), commutator zero, eigenvalues at \(p\)-th roots of unity, and action separation. Fit generator \(A_1\) only and test held-out powers; compare Clock/Fourier vs. Pizza/other algorithms across seeds [36, 18, 51]. For modular multiplication, use \(\mathbb Z_p^\times\) (order \(p-1\)); \(a=1\) is identity, \(a=0\) is absorbing, and \(A_0\) should be zero/absorbing, not \(I\) [10].
- **Grid transitions**: torus \(\mathbb Z_m\times\mathbb Z_n\) gives an exact abelian group action; test group law/commutator and local rollout. Bounded grid breaks the group at boundaries; the boundary residual is a **negative control** showing the test detects a true approximate homomorphism failure rather than noise. Use held-out actions/directions and OOD grid sizes.
- **Othello board rollout**: decode board state (and turn) from activations; fit transition/readout; test one-step and multi-step board rollout on held-out games, with legal action sequences and OOD sequence lengths; compare to identity/time-shift/last-token/bigram baselines; use Myhill-Nerode/behavioral metrics over legal continuations [28, 48]. Othello is deterministic/fully observed, but action legality is state-dependent; test transition homomorphism and rollouts rather than assuming a global group law. If the model tracks only a coarse board abstraction, report quotient/over-collapse rather than forcing an embedding.

### 7.4 Report card and thresholds

Use **relative** criteria: a homomorphism claim requires (i) decode/non-collapse above controls, (ii) one-step/fiber/group-law residuals near the noise floor and significantly below baselines/permutation nulls, (iii) rollout consistent with the Lipschitz bound and better than baselines at nontrivial horizons, and (iv) causal IIA above random-subspace controls on held-out interventions. Use permutation/random baselines and episode-bootstrap CIs rather than a universal threshold. Report all seeds, layers, actions, horizons, and failed tests; pre-register primary tests and BH-FDR the rest. For "model is a quotient of the world," report the encoding-direction test \(x\) predictable from \(s\)/conditional independence, fiber well-definedness, and behavioral equivalence; for "world is a quotient of the model," report decoding, fiber invariance, and non-collapse separately.

---

## 8. Caveats

1. **Grokking is multi-algorithm.** Clock vs. Pizza and parallel implementations [51]; one seed/layer can misrepresent the model. Classify algorithms first; report per-seed distributions.
2. **Nonlinear and multi-dimensional codes.** Fourier features are nonlinear in the input; circular features are 2D irreps [13]; raw-activation probes/operators can fail while a lifted/learned representation has exact group structure. Superposition/polysemanticity mean coordinates are not axis-aligned; run raw, probed, Fourier/EDMD, and causal-subspace analyses with SAE/subspace controls [13, 38, 39, 16].
3. **Partial observability and non-Markov state.** In POMDPs the sufficient state is a belief/history, not underlying \(s\); behavioral equivalence may be the strongest identifiable notion and exact state embedding impossible. Test observation histories/predictive equivalence; distinguish quotient/abstraction from missing state.
4. **Model/world misspecification.** \(W\) is a modeling choice; the "true" state may itself be a quotient. State the assumed \(W\), test sensitivity, and report behavioral/quotient results when state labels are ambiguous.
5. **Finite samples and DMD pitfalls.** Ridge/DMD bias, spectral pollution, non-normal transients, continuous spectra, unobserved modes, and finite-horizon/truncation effects can mimic nonlinearity or homomorphism failure [5]. Use held-out trajectories, regularization, EDMD dictionaries, and nonlinear/baseline comparisons.
6. **Gauge/identifiability.** Results depend on coordinates; use gauge-invariant residuals and Procrustes-aligned reporting. Interventions/auxiliary labels reduce gauge only up to permutation/scaling or blockwise linear maps [24, 40, 25, 43]; probes may decode information not used causally.
7. **Shortcuts and algorithmic heterogeneity.** Transformers may use automata shortcuts [30], parity pruning [29], or in-context gradient descent [49]; intermediate-layer one-step homomorphism may fail while outputs are correct. Test multiple layers/horizons; compare to shortcut/bigram baselines.
8. **Action aliasing and trivial representations.** Different actions may have identical effects; \(A_a=I\) or collapsed decoders satisfy algebra tests vacuously. Test action separation, non-collapse/rank, output/behavioral effects, and held-out actions.
9. **Causal extraction limitations.** DAS/interchange alignments can overfit; require random-subspace controls, held-out counterfactuals, and multiple seeds. IIA is intervention evidence, not proof of a unique mechanism [16, 17].
10. **Statistical caveats.** Transitions are not independent; use episode-level bootstrap/ESS. Multiple layer/action/seed tests require FDR/max-statistic correction [3]. Skill scores depend on the reference; report raw metrics and skill scores, and avoid post-hoc layer selection.

---

## References (verified)

1. Alain, G., & Bengio, Y. (2016). Understanding intermediate layers using linear classifier probes. arXiv:1610.01644.
2. Beckers, S., Eberhardt, F., & Halpern, J. Y. (2019). Approximate Causal Abstraction. arXiv:1906.11583.
3. Benjamini, Y., & Hochberg, Y. (1995). Controlling the false discovery rate: a practical and powerful approach to multiple testing. *J. R. Stat. Soc. B*, 57(1), 289–300. DOI:10.1111/j.2517-6161.1995.tb02031.x.
4. Bietti, A., Cabannes, V., Bouchacourt, D., Jegou, H., & Bottou, L. (2023). Birth of a Transformer: A Memory Viewpoint. arXiv:2306.00802.
5. Brunton, S. L., Budišić, M., Kaiser, E., & Kutz, J. N. (2021). Modern Koopman Theory for Dynamical Systems. arXiv:2102.12086.
6. Calo, S., Jonsson, A., Neu, G., Schwartz, L., & Segovia-Aguas, J. (2024). Bisimulation Metrics are Optimal Transport Distances, and Can Be Computed Efficiently. *NeurIPS 37*. DOI:10.52202/079017-4269.
7. Cohen, T. S., & Welling, M. (2016). Group Equivariant Convolutional Networks. arXiv:1602.07576.
8. Desharnais, J., Gupta, V., Jagadeesan, R., & Panangaden, P. (2004). Metrics for labelled Markov processes. *Theoretical Computer Science*, 318(3), 355–379. DOI:10.1016/j.tcs.2003.09.013.
9. Doshi, D., Das, A., He, T., & Gromov, A. (2023). To grok or not to grok: Disentangling generalization and memorization on corrupted algorithmic datasets. arXiv:2310.13061.
10. Doshi, D., He, T., Das, A., & Gromov, A. (2024). Grokking Modular Polynomials. arXiv:2406.03495.
11. Edelman, B. L., Edelman, E., Goel, S., Malach, E., & Tsilivis, N. (2024). The Evolution of Statistical Induction Heads: In-Context Learning Markov Chains. arXiv:2402.11004.
12. Efron, B. (1979). Bootstrap Methods: Another Look at the Jackknife. *Annals of Statistics*, 7(1), 1–26. DOI:10.1214/aos/1176344552.
13. Engels, J., Michaud, E. J., Liao, I., Gurnee, W., & Tegmark, M. (2024). Not All Language Model Features Are One-Dimensionally Linear. arXiv:2405.14860.
14. Ferns, N., Panangaden, P., & Precup, D. (2004). Metrics for Finite Markov Decision Processes. *UAI 2004*, 162–169.
15. Gavranović, B., Lessard, P., Dudzik, A., von Glehn, T., Araújo, J. G. M., & Veličković, P. (2024). Position: Categorical Deep Learning is an Algebraic Theory of All Architectures. arXiv:2402.15332.
16. Geiger, A., Ibeling, D., Zur, A., Chaudhary, M., Chauhan, S., Huang, J., Arora, A., Wu, Z., Goodman, N., Potts, C., et al. (2023). Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability. arXiv:2301.04709.
17. Geiger, A., Wu, Z., Potts, C., Icard, T., & Goodman, N. D. (2023). Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations (DAS). arXiv:2303.02536.
18. Gromov, A. (2023). Grokking modular arithmetic. arXiv:2301.02679.
19. Hewitt, J., & Manning, C. D. (2019). A Structural Probe for Finding Syntax in Word Representations. *NAACL 2019*. DOI:10.18653/v1/N19-1419.
20. Hoerl, A. E., & Kennard, R. W. (1970). Ridge Regression: Biased Estimation for Nonorthogonal Problems. *Technometrics*, 12(1), 55–67. DOI:10.1080/00401706.1970.10488634.
21. Hotelling, H. (1936). Relations Between Two Sets of Variates. *Biometrika*, 28(3/4), 321–377. DOI:10.1093/biomet/28.3-4.321.
22. Hyvärinen, A., & Pajunen, P. (1999). Nonlinear independent component analysis: Existence and uniqueness results. *Neural Networks*, 12(3), 429–439. DOI:10.1016/S0893-6080(98)00140-3.
23. Keurti, H., Pan, H.-R., Besserve, M., Grewe, B. F., & Schölkopf, B. (2022). Homomorphism AutoEncoder — Learning Group Structured Representations from Observed Transitions. arXiv:2207.12067.
24. Khemakhem, I., Kingma, D. P., Monti, R. P., & Hyvärinen, A. (2019/2020). Variational Autoencoders and Nonlinear ICA: A Unifying Framework. arXiv:1907.04809 (AISTATS 2020).
25. Kivva, B., Rajendran, G., Ravikumar, P., & Aragam, B. (2022). Identifiability of Deep Generative Models Without Auxiliary Information. arXiv:2206.10044; *NeurIPS 35*. DOI:10.52202/068431-1141.
26. Koopman, B. O. (1931). Hamiltonian Systems and Transformation in Hilbert Space. *PNAS*, 17(5), 315–318. DOI:10.1073/pnas.17.5.315.
27. Larsen, K. G., & Skou, A. (1991). Bisimulation through probabilistic testing. *Information and Computation*, 94(1), 1–28. DOI:10.1016/0890-5401(91)90030-6.
28. Li, K., Hopkins, A. K., Bau, D., Viégas, F., Pfister, H., & Wattenberg, M. (2022). Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task. arXiv:2210.13382.
29. Li, B. Z., Guo, Z. C., & Andreas, J. (2025). (How) Do Language Models Track State? arXiv:2503.02854.
30. Liu, B., Ash, J. T., Goel, S., Krishnamurthy, A., & Zhang, C. (2023). Transformers Learn Shortcuts to Automata. arXiv:2210.10749.
31. Locatello, F., Bauer, S., Lucic, M., Rätsch, G., Gelly, S., Schölkopf, B., & Bachem, O. (2018/2019). Challenging Common Assumptions in the Unsupervised Learning of Disentangled Representations. arXiv:1811.12359 (ICML 2019).
32. Lusch, B., Kutz, J. N., & Brunton, S. L. (2018). Deep learning for universal linear embeddings of nonlinear dynamics. *Nature Communications*, 9, 4950. DOI:10.1038/s41467-018-07210-0.
33. Mealy, G. H. (1955). A method for synthesizing sequential circuits. *Bell System Technical Journal*, 34(5), 1045–1079. DOI:10.1002/j.1538-7305.1955.tb03788.x.
34. Milner, R. (1989). *Communication and Concurrency*. Prentice Hall. (Simulation defined in Milner, IJCAI 1971.)
35. Moore, E. F. (1956). Gedanken-experiments on sequential machines. In *Automata Studies*, Princeton University Press, 129–153. DOI:10.1515/9781400882618-006.
36. Nanda, N., Chan, L., Lieberum, T., Smith, J., & Steinhardt, J. (2023). Progress measures for grokking via mechanistic interpretability. arXiv:2301.05217.
37. Nerode, A. (1958). Linear automaton transformations. *Proceedings of the AMS*, 9(4), 541–544. DOI:10.1090/S0002-9939-1958-0135681-9.
38. Park, K., Choe, Y. J., & Veitch, V. (2023). The Linear Representation Hypothesis and the Geometry of Large Language Models. arXiv:2311.03658.
39. Park, K., Choe, Y. J., Jiang, Y., & Veitch, V. (2024). The Geometry of Categorical and Hierarchical Concepts in Large Language Models. arXiv:2406.01506.
40. Roeder, G., Metz, L., & Kingma, D. P. (2020/2021). On Linear Identifiability of Learned Representations. arXiv:2007.00810 (ICML 2021).
41. Rubenstein, P. K., Weichwald, S., Bongers, S., Mooij, J. M., Janzing, D., Grosse-Wentrup, M., & Schölkopf, B. (2017). Causal Consistency of Structural Equation Models. arXiv:1707.00819.
42. Rutten, J. J. M. M. (2000). Universal coalgebra: a theory of systems. *Theoretical Computer Science*, 249(1), 3–80. DOI:10.1016/S0304-3975(00)00056-6.
43. Schmidt, T., Schneider, S., & Bethge, M. (2025). Equivariance by Contrast: Identifiable Equivariant Embeddings from Unlabeled Finite Group Actions. arXiv:2510.21706.
44. Schönemann, P. H. (1966). A Generalized Solution of the Orthogonal Procrustes Problem. *Psychometrika*, 31(1), 1–10. DOI:10.1007/BF02289451.
45. Marquis, J.-P. (2019). Category Theory. *Stanford Encyclopedia of Philosophy* (first published 1996; substantive revision 2019). https://plato.stanford.edu/entries/category-theory/.
46. Shiebler, D., Gavranović, B., & Wilson, P. (2021). Category Theory in Machine Learning. arXiv:2106.07032.
47. Tu, J. H., Rowley, C. W., Luchtenburg, D. M., Brunton, S. L., & Kutz, J. N. (2014). On dynamic mode decomposition: Theory and applications. *Journal of Computational Dynamics*, 1(2), 391–421. DOI:10.3934/jcd.2014.1.391.
48. Vafa, K., Chen, J. Y., Rambachan, A., Kleinberg, J., & Mullainathan, S. (2024). Evaluating the World Model Implicit in a Generative Model. arXiv:2406.03689.
49. von Oswald, J., Niklasson, E., Randazzo, E., Sacramento, J., Mordvintsev, A., Zhmoginov, A., & Vladymyrov, M. (2022). Transformers learn in-context by gradient descent. arXiv:2212.07677.
50. Williams, M. O., Kevrekidis, I. G., & Rowley, C. W. (2015). A Data–Driven Approximation of the Koopman Operator: Extending Dynamic Mode Decomposition. *Journal of Nonlinear Science*, 25, 1307–1346. DOI:10.1007/s00332-015-9258-5.
51. Zhong, Z., Liu, Z., Tegmark, M., & Andreas, J. (2023). The Clock and the Pizza: Two Stories in Mechanistic Explanation of Neural Networks. arXiv:2306.17844.
52. Zhou, H., Bradley, A., Littwin, E., Razin, N., Saremi, O., Susskind, J., Bengio, S., & Nakkiran, P. (2023). What Algorithms can Transformers Learn? A Study in Length Generalization. arXiv:2310.16028.

