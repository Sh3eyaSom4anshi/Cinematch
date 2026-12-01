# Discrete Mathematics Foundations of the Recommendation System

This recommendation engine is built upon foundational concepts of Discrete Mathematics: Set Theory, Binary Relations, Graph Theory, and Vector Metric Spaces.

---

## 1. Set Theory & Jaccard Metric

### Formalization
Let $U_{\text{genres}}$ be the universal set of all movie genres recognized in the catalog:
$$U_{\text{genres}} = \{\text{Action, Adventure, Animation, Comedy, Crime, Drama, Family, Fantasy, Horror, Mystery, Romance, Science Fiction, Thriller, \dots}\}$$

For any movie $m_i$, its assigned genres form a finite subset $G(m_i) \subseteq U_{\text{genres}}$.

### Set Operations in Code
1. **Intersection ($G(A) \cap G(B)$)**: Genres shared between two films.
2. **Union ($G(A) \cup G(B)$)**: Total unique genres encompassed by both films.
3. **Jaccard Similarity Coefficient ($J$)**:
   $$J(A, B) = \frac{|G(A) \cap G(B)|}{|G(A) \cup G(B)|}$$
   - $J(A, B) \in [0, 1]$
   - $J(A, B) = 1 \iff G(A) = G(B)$
   - $J(A, B) = 0 \iff G(A) \cap G(B) = \emptyset$

In `ml/recommendation_engine.py`, the Jaccard similarity is evaluated directly on every pairwise recommendation to explain metadata overlap to the user.

---

## 2. Binary Relations

### Formalization
Let $U$ be the set of users and $M$ be the set of movies in the system:
$$U = \{u_1, u_2, \dots, u_n\}, \quad M = \{m_1, m_2, \dots, m_k\}$$

A user's interaction with movies is formalized as a family of binary relations:
$$R_{\text{like}} \subseteq U \times M, \quad R_{\text{dislike}} \subseteq U \times M, \quad R_{\text{watchlist}} \subseteq U \times M$$

For user ratings on a continuous scale $[1, 10]$:
$$R_{\text{rating}} \subseteq U \times M \times [1, 10]$$

### Relational Properties
- **Non-reflexive**: $(u, u) \notin R$ (users cannot interact with users in this relation).
- **Asymmetric**: If $(u, m) \in R$, $(m, u)$ is undefined because $U \cap M = \emptyset$.
- **Transitivity**: Intransitive.
- **Relational Composition**: Recommender walks find movies $m_2$ related through common user affinities:
  $$m_1 \mathrel{R^{-1}} u \mathrel{R} m_2$$

---

## 3. Graph Theory: The Bipartite User-Movie Graph

### Definition
The recommendation domain is modeled as an undirected bipartite graph:
$$G = (V, E)$$
Where the vertex set $V$ is partitioned into two disjoint sets:
$$V = U \cup M, \quad \text{such that } U \cap M = \emptyset$$

The edge set $E \subseteq U \times M$ connects a user $u \in U$ to a movie $m \in M$ with weight $w(e)$:
- $w(e) = +1.0$ for a *Like*
- $w(e) = -1.0$ for a *Dislike*
- $w(e) = -0.25$ for a *Skip*
- $w(e) = \frac{\text{rating}}{10}$ for a numerical *Rating*

### Properties
1. **No Intra-Partition Edges**:
   $$\forall u_i, u_j \in U, (u_i, u_j) \notin E; \quad \forall m_i, m_j \in M, (m_i, m_j) \notin E$$
2. **Bipartite Paths**: A 2-hop path $u_1 \to m_1 \to u_2$ identifies collaborative neighbors who share movie tastes. A 3-hop path $u_1 \to m_1 \to u_2 \to m_2$ generates personalized recommendations.

---

## 4. Vector Metric Spaces & Cosine Similarity

### Vector Space $\mathbb{R}^{25000}$
Every movie's textual features (title, genres, director, cast[:5], keywords[:10], overview) are vectorized using Term Frequency-Inverse Document Frequency (TF-IDF):
$$\vec{v}(m) \in \mathbb{R}^{25000}$$
Where each feature weight is:
$$\text{TF-IDF}(t, d, D) = \text{TF}(t, d) \times \log\left(\frac{|D|}{1 + |\{d \in D : t \in d\}|}\right)$$

### Cosine Similarity Metric
The inner product space gives the angle $\theta$ between two movie vectors $\vec{a}$ and $\vec{b}$:
$$\text{CosineSimilarity}(\vec{a}, \vec{b}) = \frac{\vec{a} \cdot \vec{b}}{\|\vec{a}\|_2 \|\vec{b}\|_2} = \frac{\sum_{i=1}^{n} a_i b_i}{\sqrt{\sum_{i=1}^{n} a_i^2} \sqrt{\sum_{i=1}^{n} b_i^2}}$$

Computed over the unified 10,289-movie TF-IDF sparse matrix and blended with MovieLens item-item collaborative cosine similarity (`0.55 content + 0.45 collaborative`) for real-time recommendation scoring.

---

## 5. Unified Recommendation Function

The final ranking score for candidate movie $m$ given user $u$, mood $M_o$, and context $C_x$ is:
$$\text{Score}(m \mid u, M_o, C_x) = 0.30 \cdot S_{\text{content}} + 0.25 \cdot S_{\text{collab}} + 0.20 \cdot S_{\text{pref}} + 0.10 \cdot S_{\text{mood}} + 0.05 \cdot S_{\text{context}} + 0.10 \cdot S_{\text{rating}} + 0.05 \cdot B_{\text{pop}}$$
Subject to:
$$m \notin \{m_i : (u, m_i) \in R_{\text{like}}\} \quad (\text{unless context is } \textit{rewatch})$$
