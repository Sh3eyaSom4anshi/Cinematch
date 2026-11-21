import React from 'react';

export const MovieCardSkeleton = () => (
  <div style={styles.card}>
    <div className="skeleton" style={styles.poster} />
    <div style={styles.info}>
      <div className="skeleton" style={styles.title} />
      <div className="skeleton" style={styles.meta} />
    </div>
  </div>
);

export const MovieRowSkeleton = () => (
  <div style={{ margin: '2rem 0' }}>
    <div className="skeleton" style={{ width: '220px', height: '28px', marginBottom: '1rem' }} />
    <div style={{ display: 'flex', gap: '1rem', overflow: 'hidden' }}>
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} style={{ flex: '0 0 190px' }}>
          <MovieCardSkeleton />
        </div>
      ))}
    </div>
  </div>
);

const styles = {
  card: {
    backgroundColor: 'var(--bg-card)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    border: '1px solid var(--border-subtle)',
  },
  poster: {
    width: '100%',
    aspectRatio: '2 / 3',
  },
  info: {
    padding: '0.85rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  title: {
    width: '80%',
    height: '16px',
  },
  meta: {
    width: '50%',
    height: '12px',
  },
};
