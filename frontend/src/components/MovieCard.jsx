import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Bookmark, ThumbsUp, Eye, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { watchlistApi, interactionsApi } from '../api/userActions';
import { MoviePoster } from './MoviePoster';

export const MovieCard = React.memo(({ movie, matchScore, onWatchlistChange }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!movie) return null;

  const targetId = movie.tmdb_id || movie.id;

  const handleCardClick = () => {
    navigate(`/movie/${targetId}`);
  };

  const handleWatchlistClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to add movies to your watchlist', 'info');
      navigate('/login');
      return;
    }

    try {
      if (inWatchlist) {
        await watchlistApi.removeFromWatchlist(targetId);
        setInWatchlist(false);
        showToast(`Removed "${movie.title}" from watchlist`, 'info');
        if (onWatchlistChange) onWatchlistChange(targetId, false);
      } else {
        await watchlistApi.addToWatchlist(targetId);
        setInWatchlist(true);
        showToast(`Added "${movie.title}" to watchlist!`, 'success');
        if (onWatchlistChange) onWatchlistChange(targetId, true);
      }
    } catch {
      showToast('Error updating watchlist', 'error');
    }
  };

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to like movies', 'info');
      navigate('/login');
      return;
    }

    try {
      await interactionsApi.addInteraction(targetId, 'like');
      setIsLiked(true);
      showToast(`Liked "${movie.title}"! Taste profile updated.`, 'success');
    } catch {
      showToast('Failed to record like', 'error');
    }
  };

  const handleWatchedClick = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to log watched movies', 'info');
      navigate('/login');
      return;
    }

    try {
      await interactionsApi.addInteraction(targetId, 'watched');
      setIsWatched(true);
      showToast(`Marked "${movie.title}" as watched!`, 'success');
    } catch {
      showToast('Failed to log movie', 'error');
    }
  };

  const releaseYear = movie.release_year || (movie.release_date ? movie.release_date.substring(0, 4) : '');
  const genres = Array.isArray(movie.genres) ? movie.genres : [];
  const scoreVal = matchScore !== undefined && matchScore !== null ? matchScore : movie.final_score;
  const imdbRating = movie.imdb_rating || movie.vote_average;

  return (
    <motion.div
      whileHover={{ y: -7, scale: 1.025 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      style={{
        ...styles.card,
        borderColor: isHovered ? 'var(--border-hover)' : 'var(--border-subtle)',
        boxShadow: isHovered ? '0 12px 28px rgba(0,0,0,0.7)' : 'var(--shadow-sm)',
      }}
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="button"
      tabIndex={0}
    >
      {/* Poster Image Container */}
      <div style={styles.posterContainer}>
        <MoviePoster movie={movie} />

        {/* Top Badges Overlay */}
        <div style={styles.topBadges}>
          {/* IMDb Rating Badge */}
          {imdbRating > 0 && (
            <div className="badge badge-imdb" title={`Official IMDb Rating: ${imdbRating}/10`}>
              <Star size={11} fill="#000" />
              <span>{typeof imdbRating === 'number' ? imdbRating.toFixed(1) : imdbRating}</span>
            </div>
          )}

          {/* Model Match Score Badge */}
          {scoreVal !== undefined && scoreVal !== null && (
            <div
              className="badge"
              style={styles.matchBadge}
              title={`Personalized Hybrid Match Score: ${(scoreVal * 100).toFixed(0)}%`}
            >
              <span>{Math.round(scoreVal * 100)}% Match</span>
            </div>
          )}
        </div>

        {/* Hover Action Overlay */}
        {isHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={styles.actionOverlay}
          >
            <div style={styles.actionButtons}>
              <button
                type="button"
                onClick={handleWatchlistClick}
                style={{
                  ...styles.actionBtn,
                  backgroundColor: inWatchlist ? 'var(--accent-gold)' : 'rgba(0,0,0,0.7)',
                  color: inWatchlist ? '#000' : '#fff',
                }}
                title={inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
              >
                <Bookmark size={15} fill={inWatchlist ? '#000' : 'none'} />
              </button>

              <button
                type="button"
                onClick={handleLikeClick}
                style={{
                  ...styles.actionBtn,
                  backgroundColor: isLiked ? 'var(--accent-crimson)' : 'rgba(0,0,0,0.7)',
                  color: '#fff',
                }}
                title={isLiked ? 'Liked' : 'Like Movie'}
              >
                <ThumbsUp size={15} fill={isLiked ? '#fff' : 'none'} />
              </button>

              <button
                type="button"
                onClick={handleWatchedClick}
                style={{
                  ...styles.actionBtn,
                  backgroundColor: isWatched ? '#10b981' : 'rgba(0,0,0,0.7)',
                  color: '#fff',
                }}
                title={isWatched ? 'Watched' : 'Mark as Watched'}
              >
                {isWatched ? <Check size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Movie Details Footer */}
      <div style={styles.details}>
        <div style={styles.titleRow}>
          <h3 style={styles.title} title={movie.title}>
            {movie.title}
          </h3>
          {releaseYear && <span style={styles.year}>{releaseYear}</span>}
        </div>

        {genres.length > 0 && (
          <div style={styles.genres}>
            {genres.slice(0, 2).map((g, i) => (
              <span key={i} style={styles.genreTag}>
                {g}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
});

const styles = {
  card: {
    backgroundColor: 'var(--bg-card)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    border: '1px solid var(--border-subtle)',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    height: '100%',
  },
  posterContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: '2/3',
    backgroundColor: '#161922',
    overflow: 'hidden',
  },
  topBadges: {
    position: 'absolute',
    top: '8px',
    left: '8px',
    right: '8px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'none',
    zIndex: 2,
  },
  matchBadge: {
    background: 'linear-gradient(135deg, var(--accent-crimson), #8a2be2)',
    color: '#fff',
    fontWeight: 700,
    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
  },
  actionOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(10, 11, 14, 0.55)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  actionButtons: {
    display: 'flex',
    gap: '0.5rem',
  },
  actionBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  details: {
    padding: '0.75rem 0.85rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    flex: 1,
  },
  titleRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '0.4rem',
  },
  title: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#fff',
    lineHeight: 1.25,
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    flex: 1,
  },
  year: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  genres: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.3rem',
    marginTop: 'auto',
  },
  genreTag: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    padding: '0.15rem 0.4rem',
    borderRadius: '4px',
  },
};
