import React, { useState } from 'react';
import { Layers, Network, GitFork, Sigma, ChevronDown, ChevronUp } from 'lucide-react';

export const DiscreteMathCard = ({ mathData, compact = false }) => {
  const [isOpen, setIsOpen] = useState(!compact);

  return (
    <div style={styles.card}>
      <div style={styles.header} onClick={() => setIsOpen(!isOpen)}>
        <div style={styles.titleGroup}>
          <div style={styles.iconBadge}>
            <Sigma size={18} color="var(--accent-cyan)" />
          </div>
          <div>
            <h3 style={styles.title}>Discrete Mathematics Foundations</h3>
            <p style={styles.subtitle}>
              Set Theory, Binary Relations, Bipartite Graphs & Cosine Metric Spaces
            </p>
          </div>
        </div>
        <button style={styles.toggleBtn}>
          {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
      </div>

      {isOpen && (
        <div style={styles.content}>
          <div style={styles.grid}>
            {/* 1. Set Theory */}
            <div style={styles.item}>
              <div style={styles.itemHeader}>
                <Layers size={16} color="var(--accent-cyan)" />
                <span style={styles.itemTitle}>1. Set Theory & Jaccard Metric</span>
              </div>
              <p style={styles.itemText}>
                Movie metadata (genres, keywords) are modeled as finite sets{' '}
                <code>A, B ⊆ U</code>. Set overlap is measured via the Jaccard similarity coefficient:
              </p>
              <div style={styles.formula}>
                J(A, B) = |A ∩ B| / |A ∪ B|
              </div>
              {mathData?.discrete_mathematics_concepts?.set_theory?.sample_calculation && (
                <div style={styles.sampleCalc}>
                  <div style={{ color: 'var(--text-muted)' }}>Live Intersection:</div>
                  <div style={{ color: 'var(--accent-gold)' }}>
                    {JSON.stringify(mathData.discrete_mathematics_concepts.set_theory.sample_calculation.intersection)}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginTop: '4px' }}>
                    Similarity:{' '}
                    <strong>
                      {mathData.discrete_mathematics_concepts.set_theory.sample_calculation.jaccard_similarity}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Relations */}
            <div style={styles.item}>
              <div style={styles.itemHeader}>
                <GitFork size={16} color="var(--accent-crimson)" />
                <span style={styles.itemTitle}>2. Binary Relations</span>
              </div>
              <p style={styles.itemText}>
                User feedback is formalized as a heterogeneous binary relation{' '}
                <code>R ⊆ User × Movie</code> parameterized by interaction predicates:
              </p>
              <div style={styles.formula}>
                (u, m) ∈ R_like ∨ R_skip ∨ R_dislike
              </div>
              <p style={styles.itemSubtext}>
                Properties: Non-reflexive, asymmetric, dynamic weight propagation.
              </p>
            </div>

            {/* 3. Bipartite Graph Theory */}
            <div style={styles.item}>
              <div style={styles.itemHeader}>
                <Network size={16} color="var(--accent-gold)" />
                <span style={styles.itemTitle}>3. Graph Theory (Bipartite Model)</span>
              </div>
              <p style={styles.itemText}>
                The interaction domain is structured as an undirected bipartite graph{' '}
                <code>G = (U, M, E)</code> where:
              </p>
              <div style={styles.formula}>
                V = U ∪ M, U ∩ M = ∅, E ⊆ U × M
              </div>
              <p style={styles.itemSubtext}>
                No intra-partition edges exist; recommendations compute neighbor affinity across bipartite walks.
              </p>
            </div>

            {/* 4. Metric Spaces & Vectors */}
            <div style={styles.item}>
              <div style={styles.itemHeader}>
                <Sigma size={16} color="var(--accent-purple)" />
                <span style={styles.itemTitle}>4. Vector Space & Cosine Metric</span>
              </div>
              <p style={styles.itemText}>
                Movies mapped into 10,000-dimensional TF-IDF Euclidean vector space ℝ¹⁰⁰⁰⁰. Angle between tag vectors:
              </p>
              <div style={styles.formula}>
                cos(θ) = (u · v) / (||u|| ||v||)
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                Weights: 0.40 Content + 0.25 Pref + 0.15 Mood + 0.10 Context + 0.10 Rating
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  card: {
    backgroundColor: '#12141d',
    border: '1px solid rgba(0, 210, 211, 0.25)',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    margin: '2rem 0',
  },
  header: {
    padding: '1.2rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    background: 'linear-gradient(to right, rgba(0, 210, 211, 0.05), transparent)',
  },
  titleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.9rem',
  },
  iconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: 'rgba(0, 210, 211, 0.12)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#fff',
  },
  subtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  toggleBtn: {
    color: 'var(--text-muted)',
    padding: '4px',
  },
  content: {
    padding: '0 1.5rem 1.5rem',
    borderTop: '1px solid var(--border-subtle)',
    paddingTop: '1.2rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '1.2rem',
  },
  item: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    padding: '1rem',
  },
  itemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.6rem',
  },
  itemTitle: {
    fontSize: '0.88rem',
    fontWeight: 700,
    color: '#fff',
  },
  itemText: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.45,
    marginBottom: '0.6rem',
  },
  itemSubtext: {
    fontSize: '0.74rem',
    color: 'var(--text-muted)',
    marginTop: '0.4rem',
  },
  formula: {
    backgroundColor: '#0a0b0e',
    padding: '0.45rem 0.75rem',
    borderRadius: '4px',
    fontSize: '0.82rem',
    fontFamily: 'monospace',
    color: 'var(--accent-cyan)',
    border: '1px solid rgba(0, 210, 211, 0.15)',
    textAlign: 'center',
  },
  sampleCalc: {
    marginTop: '0.6rem',
    fontSize: '0.78rem',
    backgroundColor: '#0a0b0e',
    padding: '0.5rem',
    borderRadius: '4px',
  },
};
