import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Info, Star, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { watchlistApi } from '../api/userActions';

export const HeroBanner = ({ movie }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  if (!movie) return null;

  const handleWatchlist = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to save movies to your watchlist', 'info');
      navigate('/login');
      return;
    }
    try {
      await watchlistApi.addToWatchlist(movie.tmdb_id);
      showToast(`Added "${movie.title}" to your watchlist!`, 'success');
    } catch {
      showToast('Error saving to watchlist', 'error');
    }
  };

  const backdropUrl = movie.backdrop_url || movie.poster_url;
  const genres = Array.isArray(movie.genres) ? movie.genres : [];

  return (
    <div style={styles.heroWrapper}>
      {/* Background Graphic with Vignette & Gradients */}
      <div style={styles.backdropLayer}>
        {backdropUrl && (
          <img
            src={backdropUrl}
            alt={movie.title}
            style={styles.backdropImg}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div style={styles.gradientOverlayLeft} />
        <div style={styles.gradientOverlayBottom} />
      </div>

      {/* Content Container */}
      <div className="container" style={styles.heroContent}>
        <div style={styles.metaRow}>
          <span className="badge badge-netflix">FEATURED SPOTLIGHT</span>
          {movie.vote_average > 0 && (
            <span className="badge badge-imdb">
              <Star size={11} fill="#000" />
              {movie.vote_average.toFixed(1)} IMDb
            </span>
          )}
          <span className="badge badge-subtle">{movie.original_language_name || 'English'}</span>
          {movie.release_date && (
            <span className="badge badge-subtle">{movie.release_date.substring(0, 4)}</span>
          )}
        </div>

        <h1 style={styles.heroTitle}>{movie.title}</h1>

        {genres.length > 0 && (
          <div style={styles.genresRow}>
            {genres.map((g, i) => (
              <span key={i} style={styles.heroGenre}>
                {g}
              </span>
            ))}
          </div>
        )}

        <p style={styles.heroOverview}>
          {movie.overview
            ? movie.overview.length > 220
              ? `${movie.overview.substring(0, 220)}...`
              : movie.overview
            : 'Explore complete metadata, credits, and personalized AI similarity rankings.'}
        </p>

        <div style={styles.ctaRow}>
          <button
            onClick={() => navigate(`/movie/${movie.tmdb_id}`)}
            className="btn btn-primary"
            style={{ padding: '0.8rem 1.6rem', fontSize: '1rem' }}
          >
            <Info size={18} />
            Explore Movie Details
          </button>
          <button
            onClick={handleWatchlist}
            className="btn btn-secondary"
            style={{ padding: '0.8rem 1.4rem' }}
          >
            <Bookmark size={18} />
            Add to Watchlist
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  heroWrapper: {
    position: 'relative',
    height: '68vh',
    minHeight: '480px',
    maxHeight: '620px',
    display: 'flex',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#0a0b0e',
    marginBottom: '1rem',
  },
  backdropLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '65%',
    height: '100%',
    zIndex: 1,
  },
  backdropImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'top center',
    filter: 'brightness(0.65) contrast(1.1)',
  },
  gradientOverlayLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: '70%',
    background: 'linear-gradient(to right, var(--bg-dark) 20%, rgba(10, 11, 14, 0.85) 60%, transparent 100%)',
  },
  gradientOverlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
    background: 'linear-gradient(to top, var(--bg-dark) 10%, transparent 100%)',
  },
  heroContent: {
    position: 'relative',
    zIndex: 2,
    maxWidth: '680px',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '1rem',
    flexWrap: 'wrap',
  },
  heroTitle: {
    fontSize: 'clamp(2.2rem, 4.5vw, 3.6rem)',
    fontWeight: 800,
    lineHeight: 1.1,
    marginBottom: '0.8rem',
    color: '#fff',
    textShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
  },
  genresRow: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1rem',
    flexWrap: 'wrap',
  },
  heroGenre: {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'var(--accent-gold)',
    background: 'rgba(245, 197, 24, 0.1)',
    border: '1px solid rgba(245, 197, 24, 0.25)',
    padding: '3px 10px',
    borderRadius: 'var(--radius-full)',
  },
  heroOverview: {
    fontSize: '1rem',
    lineHeight: 1.6,
    color: 'var(--text-secondary)',
    marginBottom: '1.8rem',
    textShadow: '0 2px 8px rgba(0,0,0,0.5)',
  },
  ctaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
};
