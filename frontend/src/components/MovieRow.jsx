import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MovieCard } from './MovieCard';

export const MovieRow = ({ title, subtitle, movies = [], onWatchlistChange }) => {
  const rowRef = useRef(null);

  const scroll = (direction) => {
    if (rowRef.current) {
      const scrollAmount = rowRef.current.clientWidth * 0.75;
      rowRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (!movies || movies.length === 0) {
    return null;
  }

  return (
    <div style={styles.section}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>{title}</h2>
          {subtitle && <p style={styles.subtitle}>{subtitle}</p>}
        </div>
        <div style={styles.controls}>
          <button
            onClick={() => scroll('left')}
            style={styles.arrowBtn}
            aria-label="Scroll left"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scroll('right')}
            style={styles.arrowBtn}
            aria-label="Scroll right"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div ref={rowRef} style={styles.row}>
        {movies.map((movie, idx) => (
          <div key={movie.tmdb_id || movie.id || movie.imdb_id || idx} style={styles.cardItem}>
            <MovieCard
              movie={movie}
              matchScore={movie.final_score || movie.similarity_score}
              onWatchlistChange={onWatchlistChange}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  section: {
    margin: '2rem 0',
    position: 'relative',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: '1rem',
    padding: '0 0.5rem',
  },
  title: {
    fontSize: '1.35rem',
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  controls: {
    display: 'flex',
    gap: '0.4rem',
  },
  arrowBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background var(--transition-fast)',
    border: '1px solid var(--border-subtle)',
  },
  row: {
    display: 'flex',
    gap: '1rem',
    overflowX: 'auto',
    scrollSnapType: 'x mandatory',
    padding: '0.5rem',
    scrollbarWidth: 'none', // Firefox
    msOverflowStyle: 'none', // IE
  },
  cardItem: {
    flex: '0 0 190px',
    scrollSnapAlign: 'start',
  },
};
