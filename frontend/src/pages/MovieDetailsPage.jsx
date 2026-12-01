import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Star,
  Bookmark,
  ThumbsUp,
  ThumbsDown,
  Eye,
  Calendar,
  Clock,
  Globe,
  Film,
  Play,
  ExternalLink,
  Sparkles,
  Info,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { moviesApi } from '../api/movies';
import { recommendationsApi } from '../api/recommendations';
import { interactionsApi, ratingsApi, watchlistApi } from '../api/userActions';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StarRating } from '../components/StarRating';
import { MovieCard } from '../components/MovieCard';
import { MovieCardSkeleton } from '../components/Skeleton';
import { MoviePoster } from '../components/MoviePoster';

export const MovieDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [movie, setMovie] = useState(null);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [similarError, setSimilarError] = useState(null);

  // User interaction states
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const fetchSimilarMovies = async (movieId, currentMovie = null) => {
    setSimilarLoading(true);
    setSimilarError(null);
    try {
      let res = await moviesApi.getSimilarMovies(movieId, 12);
      let list = res?.results || [];
      // Backup check via /api/recommendations/similar/:id if primary returns empty
      if (list.length === 0) {
        try {
          const backupRes = await recommendationsApi.getSimilar(movieId, 12);
          list = backupRes?.results || [];
        } catch {
          // ignore backup error if primary succeeded with empty list
        }
      }
      // Ensure currently opened movie is never listed among recommendations
      const currentTmdbId = currentMovie?.tmdb_id ? Number(currentMovie.tmdb_id) : Number(movieId);
      const currentTitle = currentMovie?.title?.trim().toLowerCase();
      const filtered = list.filter((m) => {
        if (m.tmdb_id && Number(m.tmdb_id) === currentTmdbId) return false;
        if (currentTitle && m.title && m.title.trim().toLowerCase() === currentTitle) return false;
        return true;
      });
      setSimilarMovies(filtered);
    } catch (err) {
      console.error('Error fetching similar movies:', err);
      setSimilarError('Unable to load similar movie recommendations right now.');
    } finally {
      setSimilarLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchMovieDetails = async () => {
      setLoading(true);
      setSimilarLoading(true);
      setSimilarError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        const movieData = await moviesApi.getMovieDetails(id);
        if (!active) return;
        setMovie(movieData);

        if (movieData.user_state) {
          setIsLiked(movieData.user_state.is_liked || false);
          setIsDisliked(movieData.user_state.is_disliked || false);
          setInWatchlist(movieData.user_state.in_watchlist || false);
          setUserRating(movieData.user_state.user_rating || 0);
        }
        setLoading(false);

        // Fetch similar movies independently so movie details always render immediately
        await fetchSimilarMovies(movieData.tmdb_id || id, movieData);
      } catch (err) {
        if (!active) return;
        console.error('Error fetching movie details:', err);
        showToast('Movie not found or failed to load', 'error');
        setLoading(false);
        setSimilarLoading(false);
      }
    };

    fetchMovieDetails();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  const requireAuth = () => {
    if (!isAuthenticated) {
      showToast('Please sign in to perform this action', 'info');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleLike = async () => {
    if (!requireAuth()) return;
    setIsSubmittingAction(true);
    try {
      await interactionsApi.addInteraction(movie.tmdb_id, 'like');
      setIsLiked(true);
      setIsDisliked(false);
      showToast(`Liked "${movie.title}". Added to your recommendation profile!`, 'success');
    } catch {
      showToast('Failed to record action', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleDislike = async () => {
    if (!requireAuth()) return;
    setIsSubmittingAction(true);
    try {
      await interactionsApi.addInteraction(movie.tmdb_id, 'dislike');
      setIsDisliked(true);
      setIsLiked(false);
      showToast(`Recorded dislike for "${movie.title}". Recommendations adjusted.`, 'info');
    } catch {
      showToast('Failed to record action', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleWatched = async () => {
    if (!requireAuth()) return;
    setIsSubmittingAction(true);
    try {
      await interactionsApi.addInteraction(movie.tmdb_id, 'watched');
      setIsWatched(true);
      showToast(`Marked "${movie.title}" as watched!`, 'success');
    } catch {
      showToast('Failed to record action', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleWatchlist = async () => {
    if (!requireAuth()) return;
    setIsSubmittingAction(true);
    try {
      if (inWatchlist) {
        await watchlistApi.removeFromWatchlist(movie.tmdb_id);
        setInWatchlist(false);
        showToast(`Removed "${movie.title}" from watchlist`, 'info');
      } else {
        await watchlistApi.addToWatchlist(movie.tmdb_id);
        setInWatchlist(true);
        showToast(`Added "${movie.title}" to watchlist!`, 'success');
      }
    } catch {
      showToast('Failed to update watchlist', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRating = async (ratingVal) => {
    if (!requireAuth()) return;
    setIsSubmittingAction(true);
    try {
      // ratingVal is on a 1-5 star scale; multiply by 2 for standard 10-point scale in backend
      const scaledVal = ratingVal <= 5.0 ? ratingVal * 2.0 : ratingVal;
      await ratingsApi.rateMovie(movie.tmdb_id, scaledVal);
      setUserRating(ratingVal);
      showToast(`Rated "${movie.title}" ${ratingVal} ★!`, 'success');
    } catch {
      showToast('Failed to submit rating', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleWatchTrailer = () => {
    if (movie?.trailer_url) {
      window.open(movie.trailer_url, '_blank');
    } else {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${movie.title} ${movie.release_year || ''} official trailer`
      )}`;
      window.open(searchUrl, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <div style={{ color: 'var(--text-muted)' }}>Loading movie presentation...</div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2>Movie Not Found</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>
          The requested movie could not be located in our catalogue.
        </p>
        <button onClick={() => navigate('/')} className="btn btn-primary">
          Back to Catalogue
        </button>
      </div>
    );
  }

  const genres = Array.isArray(movie.genres) ? movie.genres : [];
  const castList = Array.isArray(movie.cast) ? movie.cast : [];
  const keywordsList = Array.isArray(movie.keywords) ? movie.keywords : [];
  const imdbRating = movie.imdb_rating || movie.vote_average;
  const imdbVotes = movie.imdb_votes || movie.vote_count;
  const backdropSrc = movie.backdrop_url || movie.poster_url;

  return (
    <div style={styles.page}>
      {/* Backdrop Layer */}
      <div style={styles.backdropLayer}>
        {backdropSrc && (
          <img
            src={backdropSrc}
            alt={movie.title}
            style={styles.backdropImg}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div style={styles.backdropGradient} />
      </div>

      <div className="container" style={styles.detailsContainer}>
        {/* Main Details Presentation */}
        <div className="movie-details-grid" style={styles.layoutGrid}>
          {/* Left Column: Poster & Quick Actions */}
          <div style={styles.leftCol}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              style={styles.posterBox}
            >
              <MoviePoster movie={movie} size="details" />
            </motion.div>

            {/* Quick Actions Bar */}
            <div style={styles.actionBar}>
              <button
                onClick={handleLike}
                disabled={isSubmittingAction}
                className={`btn-icon ${isLiked ? 'active-like' : ''}`}
                title="Like movie"
              >
                <ThumbsUp size={18} fill={isLiked ? '#fff' : 'none'} />
              </button>
              <button
                onClick={handleDislike}
                disabled={isSubmittingAction}
                className="btn-icon"
                style={{ color: isDisliked ? '#ff4757' : 'inherit' }}
                title="Dislike movie"
              >
                <ThumbsDown size={18} fill={isDisliked ? '#ff4757' : 'none'} />
              </button>
              <button
                onClick={handleWatched}
                disabled={isSubmittingAction}
                className="btn-icon"
                style={{ backgroundColor: isWatched ? '#10b981' : undefined, color: isWatched ? '#fff' : 'inherit' }}
                title={isWatched ? 'Watched' : 'Mark as Watched'}
              >
                <Eye size={18} />
              </button>
              <button
                onClick={handleWatchlist}
                disabled={isSubmittingAction}
                className={`btn-icon ${inWatchlist ? 'active-watchlist' : ''}`}
                title={inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
              >
                <Bookmark size={18} fill={inWatchlist ? '#000' : 'none'} />
              </button>
            </div>

            {/* Interactive 1-5 Star Rating Picker */}
            <div style={styles.userRatingBox}>
              <div style={styles.userRatingHeader}>
                <Star size={16} color="var(--accent-gold)" />
                <span>Your Rating (1 - 5 Stars)</span>
              </div>
              <StarRating
                currentRating={userRating}
                onRate={handleRating}
                disabled={isSubmittingAction}
              />
            </div>

            {/* Trailer Action Button */}
            <button
              onClick={handleWatchTrailer}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '0.75rem', marginTop: '0.75rem' }}
            >
              <Play size={16} fill="#fff" />
              Watch Official Trailer
            </button>
          </div>

          {/* Right Column: Information, Badges, Metadata */}
          <div style={styles.rightCol}>
            {/* Title & Original Title */}
            <h1 style={styles.movieTitle}>{movie.title}</h1>
            {movie.original_title && movie.original_title !== movie.title && (
              <div style={styles.originalTitle}>
                Original: <em>{movie.original_title}</em>
              </div>
            )}

            {/* Source Badges & Metadata */}
            <div style={styles.metaRow}>
              {imdbRating > 0 && (
                <div className="badge badge-imdb" style={{ fontSize: '0.85rem', padding: '4px 8px' }}>
                  <Star size={13} fill="#000" />
                  <strong>{typeof imdbRating === 'number' ? imdbRating.toFixed(1) : imdbRating}</strong> / 10 IMDb
                  {imdbVotes > 0 && (
                    <span style={{ opacity: 0.75, marginLeft: '4px' }}>
                      ({imdbVotes.toLocaleString()} votes)
                    </span>
                  )}
                </div>
              )}

              {movie.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${movie.imdb_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="badge badge-subtle"
                  style={{ textDecoration: 'none' }}
                >
                  IMDb {movie.imdb_id} <ExternalLink size={10} style={{ marginLeft: 3 }} />
                </a>
              )}

              {movie.movielens_id && (
                <span className="badge" style={{ backgroundColor: '#0077b6', color: '#fff' }}>
                  MovieLens #{movie.movielens_id}
                </span>
              )}

              <span className="badge badge-subtle">TMDB #{movie.tmdb_id}</span>

              {movie.release_year && (
                <div style={styles.metaPill}>
                  <Calendar size={14} />
                  <span>{movie.release_year}</span>
                </div>
              )}

              {movie.runtime ? (
                <div style={styles.metaPill}>
                  <Clock size={14} />
                  <span>{movie.runtime} min</span>
                </div>
              ) : null}

              {movie.original_language_name && (
                <div style={styles.metaPill}>
                  <Globe size={14} />
                  <span>{movie.original_language_name}</span>
                </div>
              )}
            </div>

            {/* Genre Pills */}
            {genres.length > 0 && (
              <div style={styles.genresRow}>
                {genres.map((g, i) => (
                  <span key={i} style={styles.genrePill}>
                    {g}
                  </span>
                ))}
              </div>
            )}

            {/* Synopsis */}
            <div style={styles.sectionBlock}>
              <h3 style={styles.sectionHeading}>Overview</h3>
              <p style={styles.overviewText}>
                {movie.overview || 'No synopsis provided for this title in the unified catalogue.'}
              </p>
            </div>

            {/* Director & Cast Credits */}
            <div style={styles.creditsGrid}>
              {movie.director && (
                <div style={styles.creditItem}>
                  <span style={styles.creditRole}>Director</span>
                  <span style={styles.creditName}>{movie.director}</span>
                </div>
              )}

              {castList.length > 0 && (
                <div style={styles.creditItem}>
                  <span style={styles.creditRole}>Top Cast</span>
                  <span style={styles.creditName}>{castList.join(', ')}</span>
                </div>
              )}
            </div>

            {/* Keywords / Content Tags */}
            {keywordsList.length > 0 && (
              <div style={styles.sectionBlock}>
                <span style={styles.creditRole}>Thematic Keywords</span>
                <div style={styles.keywordsWrap}>
                  {keywordsList.map((k, i) => (
                    <span key={i} style={styles.keywordTag}>
                      #{k}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Similar Movies / You May Also Like Section */}
        <div style={{ marginTop: '4rem' }}>
          <div style={styles.similarHeader}>
            <div>
              <h2 style={{ fontSize: '1.4rem', color: '#fff', fontWeight: 700 }}>
                You May Also Like — Similar Movies
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 2 }}>
                Movies with similar themes, storylines, and genre appeal
              </p>
            </div>
          </div>

          {similarLoading ? (
            <div style={styles.similarGrid}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <MovieCardSkeleton key={i} />
              ))}
            </div>
          ) : similarError ? (
            <div className="empty-state-box">
              <AlertCircle size={36} color="var(--accent-crimson)" style={{ margin: '0 auto 0.6rem auto' }} />
              <h3>Could Not Load Similar Movies</h3>
              <p style={{ marginBottom: '1rem' }}>{similarError}</p>
              <button
                onClick={() => fetchSimilarMovies(movie.tmdb_id || id, movie)}
                className="btn btn-secondary"
                style={{ margin: '0 auto' }}
              >
                <RotateCcw size={15} />
                Retry Similar Movies
              </button>
            </div>
          ) : similarMovies.length > 0 ? (
            <div style={styles.similarGrid}>
              {similarMovies.map((simMovie, idx) => (
                <div key={simMovie.tmdb_id || simMovie.id || idx} style={styles.similarCardWrap}>
                  <MovieCard
                    movie={simMovie}
                    matchScore={simMovie.similarity_score}
                  />
                  {simMovie.explanation && (
                    <div style={styles.explanationText}>
                      {simMovie.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state-box">
              <Film size={32} color="var(--text-muted)" style={{ margin: '0 auto 0.6rem auto' }} />
              <h3>No Similar Movies Found</h3>
              <p>No closely matching titles are currently available for "{movie.title}".</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    position: 'relative',
    paddingBottom: '4rem',
  },
  backdropLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '460px',
    overflow: 'hidden',
    zIndex: 0,
  },
  backdropImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    filter: 'blur(32px) brightness(0.25)',
    transform: 'scale(1.1)',
  },
  backdropGradient: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(to bottom, transparent 20%, var(--bg-dark) 95%)',
  },
  detailsContainer: {
    position: 'relative',
    zIndex: 1,
    paddingTop: '2.5rem',
  },
  layoutGrid: {
    display: 'grid',
    gridTemplateColumns: '300px 1fr',
    gap: '2.5rem',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  posterBox: {
    width: '100%',
    aspectRatio: '2/3',
    borderRadius: '14px',
    overflow: 'hidden',
    border: '1px solid var(--border-hover)',
    boxShadow: '0 16px 36px rgba(0,0,0,0.8)',
    backgroundColor: '#161922',
  },
  actionBar: {
    display: 'flex',
    justifyContent: 'center',
    gap: '0.75rem',
    padding: '0.65rem',
    backgroundColor: '#12141c',
    borderRadius: '12px',
    border: '1px solid var(--border-subtle)',
  },
  userRatingBox: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  userRatingHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  movieTitle: {
    fontSize: '2.4rem',
    fontWeight: 800,
    color: '#fff',
    lineHeight: 1.15,
    letterSpacing: '-0.03em',
  },
  originalTitle: {
    fontSize: '0.95rem',
    color: 'var(--text-muted)',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.65rem',
  },
  metaPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.82rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: '0.2rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid var(--border-subtle)',
  },
  genresRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  genrePill: {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#fff',
    backgroundColor: 'rgba(229, 9, 20, 0.15)',
    border: '1px solid rgba(229, 9, 20, 0.35)',
    padding: '0.3rem 0.8rem',
    borderRadius: '16px',
  },
  sectionBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  sectionHeading: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#fff',
  },
  overviewText: {
    fontSize: '0.95rem',
    lineHeight: 1.65,
    color: 'var(--text-secondary)',
  },
  creditsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '0.85rem',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: '1rem',
    borderRadius: '10px',
    border: '1px solid var(--border-subtle)',
  },
  creditItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  creditRole: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
  },
  creditName: {
    fontSize: '0.92rem',
    fontWeight: 500,
    color: '#fff',
  },
  keywordsWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.4rem',
    marginTop: '0.3rem',
  },
  keywordTag: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
  },
  similarHeader: {
    marginBottom: '1.25rem',
  },
  similarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '1.25rem',
  },
  similarCardWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  explanationText: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
    lineHeight: 1.3,
  },
};
