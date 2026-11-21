import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check, X, Film, Compass } from 'lucide-react';
import { profileApi } from '../api/userActions';
import { useToast } from '../context/ToastContext';
import { MoviePoster } from './MoviePoster';

const AVAILABLE_GENRES = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime',
  'Documentary', 'Drama', 'Fantasy', 'Horror', 'Mystery',
  'Romance', 'Sci-Fi', 'Thriller', 'War', 'Western'
];

const ONBOARDING_STARTER_MOVIES = [
  { id: 27205, title: 'Inception', year: 2010, poster_url: 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', genres: ['Action', 'Sci-Fi'] },
  { id: 155, title: 'The Dark Knight', year: 2008, poster_url: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg', genres: ['Action', 'Crime'] },
  { id: 157336, title: 'Interstellar', year: 2014, poster_url: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', genres: ['Adventure', 'Drama', 'Sci-Fi'] },
  { id: 496243, title: 'Parasite', year: 2019, poster_url: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg', genres: ['Comedy', 'Drama', 'Thriller'] },
  { id: 680, title: 'Pulp Fiction', year: 1994, poster_url: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg', genres: ['Crime', 'Drama'] },
  { id: 862, title: 'Toy Story', year: 1995, poster_url: 'https://image.tmdb.org/t/p/w500/uXDfjJbdP4ijW5hWSBrPrlKpxab.jpg', genres: ['Animation', 'Comedy'] },
  { id: 603, title: 'The Matrix', year: 1999, poster_url: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', genres: ['Action', 'Sci-Fi'] },
  { id: 129, title: 'Spirited Away', year: 2001, poster_url: 'https://image.tmdb.org/t/p/w500/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg', genres: ['Animation', 'Fantasy'] },
  { id: 278, title: 'The Shawshank Redemption', year: 1994, poster_url: 'https://image.tmdb.org/t/p/w500/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg', genres: ['Drama', 'Crime'] },
  { id: 550, title: 'Fight Club', year: 1999, poster_url: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', genres: ['Drama'] },
  { id: 98, title: 'Gladiator', year: 2000, poster_url: 'https://image.tmdb.org/t/p/w500/ty8TGRuvJLPUmAR1H1nRIsgwvim.jpg', genres: ['Action', 'Drama'] },
  { id: 24428, title: 'The Avengers', year: 2012, poster_url: 'https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg', genres: ['Action', 'Sci-Fi'] },
];

export const ColdStartModal = ({ isOpen, onClose, onComplete }) => {
  const [selectedGenres, setSelectedGenres] = useState(['Action', 'Sci-Fi']);
  const [selectedMovies, setSelectedMovies] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  if (!isOpen) return null;

  const toggleGenre = (genre) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const toggleMovie = (id) => {
    if (selectedMovies.includes(id)) {
      setSelectedMovies(selectedMovies.filter((m) => m !== id));
    } else {
      setSelectedMovies([...selectedMovies, id]);
    }
  };

  const handleSubmit = async () => {
    if (selectedGenres.length === 0) {
      showToast('Please select at least 1 favorite genre', 'info');
      return;
    }

    setSubmitting(true);
    try {
      await profileApi.completeOnboarding({
        genres: selectedGenres,
        movie_ids: selectedMovies,
      });
      showToast('Your CineMatch taste profile is now initialized!', 'success');
      if (onComplete) onComplete();
      onClose();
    } catch (err) {
      console.error('Onboarding error:', err);
      showToast('Failed to save preferences. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div style={styles.overlay}>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={styles.modal}
        >
          {/* Header */}
          <div style={styles.header}>
            <div style={styles.titleWrap}>
              <div style={styles.iconBadge}>
                <Sparkles size={20} color="#fff" />
              </div>
              <div>
                <h2 style={styles.title}>Tailor Your CineMatch Experience</h2>
                <p style={styles.subtitle}>
                  Select your favorite genres and movies you already love to ignite your recommendation engine.
                </p>
              </div>
            </div>
            <button onClick={onClose} style={styles.closeBtn} aria-label="Close modal">
              <X size={20} color="var(--text-secondary)" />
            </button>
          </div>

          <div style={styles.body}>
            {/* Step 1: Genres */}
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <span style={styles.stepBadge}>STEP 1</span>
                <span style={styles.sectionTitle}>Favorite Genres (Pick at least 2)</span>
              </div>
              <div style={styles.genresGrid}>
                {AVAILABLE_GENRES.map((genre) => {
                  const isSelected = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      style={{
                        ...styles.genreChip,
                        backgroundColor: isSelected ? 'var(--accent-crimson)' : 'rgba(255, 255, 255, 0.05)',
                        borderColor: isSelected ? 'var(--accent-crimson)' : 'var(--border-subtle)',
                        color: isSelected ? '#fff' : 'var(--text-secondary)',
                      }}
                    >
                      {isSelected && <Check size={14} style={{ marginRight: 4 }} />}
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Movies */}
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <span style={styles.stepBadge}>STEP 2</span>
                <span style={styles.sectionTitle}>Movies You Love (Optional, but enhances accuracy)</span>
              </div>
              <div style={styles.moviesGrid}>
                {ONBOARDING_STARTER_MOVIES.map((movie) => {
                  const isSelected = selectedMovies.includes(movie.id);
                  return (
                    <div
                      key={movie.id}
                      onClick={() => toggleMovie(movie.id)}
                      style={{
                        ...styles.movieCard,
                        borderColor: isSelected ? 'var(--accent-crimson)' : 'var(--border-subtle)',
                      }}
                    >
                      <MoviePoster movie={movie} showInfo={false} />
                      <div
                        style={{
                          ...styles.movieOverlay,
                          backgroundColor: isSelected ? 'rgba(229, 9, 20, 0.85)' : 'rgba(0, 0, 0, 0.5)',
                        }}
                      >
                        {isSelected ? (
                          <div style={styles.checkedCircle}>
                            <Check size={16} color="#fff" />
                          </div>
                        ) : (
                          <span style={styles.movieTitle}>{movie.title}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Controls */}
          <div style={styles.footer}>
            <button onClick={onClose} className="btn btn-secondary" style={{ padding: '0.65rem 1.4rem' }}>
              Skip for now
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn btn-primary"
              style={{ padding: '0.65rem 1.8rem', minWidth: '180px' }}
            >
              <Sparkles size={16} />
              {submitting ? 'Calibrating...' : 'Start Discovering'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '1.5rem',
  },
  modal: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-hover)',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '780px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '1.5rem',
    borderBottom: '1px solid var(--border-subtle)',
  },
  titleWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  iconBadge: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, var(--accent-crimson), #8a2be2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#fff',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    marginTop: '3px',
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
  },
  body: {
    padding: '1.5rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  stepBadge: {
    fontSize: '0.7rem',
    fontWeight: 800,
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    background: 'rgba(255, 255, 255, 0.1)',
    color: 'var(--accent-gold)',
  },
  sectionTitle: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#fff',
  },
  genresGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  genreChip: {
    padding: '0.45rem 0.9rem',
    borderRadius: '20px',
    fontSize: '0.85rem',
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid',
    transition: 'all 0.15s ease',
    display: 'inline-flex',
    alignItems: 'center',
  },
  moviesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
    gap: '0.65rem',
  },
  movieCard: {
    position: 'relative',
    aspectRatio: '2/3',
    borderRadius: '8px',
    overflow: 'hidden',
    cursor: 'pointer',
    border: '2px solid transparent',
    transition: 'all 0.2s ease',
  },
  moviePoster: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  movieOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.4rem',
    textAlign: 'center',
    transition: 'background 0.2s ease',
  },
  movieTitle: {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: '#fff',
    textShadow: '0 2px 4px rgba(0,0,0,0.8)',
  },
  checkedCircle: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent-crimson)',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '1rem',
    padding: '1.25rem 1.5rem',
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: '#0d0f16',
  },
};
