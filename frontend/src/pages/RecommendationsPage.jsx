import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, SlidersHorizontal, Info, Check, Filter, Search } from 'lucide-react';
import { recommendationsApi } from '../api/recommendations';
import { moviesApi } from '../api/movies';
import { useAuth } from '../context/AuthContext';
import { MovieCard } from '../components/MovieCard';
import { MovieCardSkeleton } from '../components/Skeleton';
import { DiscreteMathCard } from '../components/DiscreteMathCard';

export const RecommendationsPage = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const { isAuthenticated, user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [genresList, setGenresList] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState('');
  const [mathSummary, setMathSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      if (searchQuery.trim()) {
        const [searchRes, genresRes, mathRes] = await Promise.all([
          moviesApi.searchMovies({ q: searchQuery.trim(), limit: 30 }),
          moviesApi.getGenres(),
          recommendationsApi.getDiscreteMath(),
        ]);
        setRecommendations(searchRes.results || []);
        setGenresList(genresRes.genres || []);
        setMathSummary(mathRes);
      } else {
        const [recsRes, genresRes, mathRes] = await Promise.all([
          recommendationsApi.getPersonalized({ limit: 24 }),
          moviesApi.getGenres(),
          recommendationsApi.getDiscreteMath(),
        ]);
        setRecommendations(recsRes.results || []);
        setGenresList(genresRes.genres || []);
        setMathSummary(mathRes);
      }
    } catch (err) {
      console.error('Error fetching recommendations/search:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [isAuthenticated, searchQuery]);

  const filteredRecs = selectedGenre
    ? recommendations.filter((m) =>
        Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
      )
    : recommendations;

  return (
    <div className="container" style={{ padding: '2rem 1.5rem 5rem' }}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.badgeWrapper}>
          <Sparkles size={16} color="var(--accent-crimson)" />
          <span style={styles.headerBadge}>
            {searchQuery ? 'CATALOGUE SEARCH RESULTS' : 'PERSONALIZED DISCOVERY'}
          </span>
        </div>
        <h1 style={styles.title}>
          {searchQuery
            ? `Search Results for "${searchQuery}" (${filteredRecs.length} movies)`
            : isAuthenticated
            ? `Curated For You, ${user?.name}`
            : 'Top Recommendations'}
        </h1>
        <p style={styles.description}>
          Discover movies personalized to your cinematic taste and viewing preferences.
        </p>
      </div>

      {/* Genre Filter Bar */}
      <div style={styles.filterBar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
          <Filter size={15} />
          <span style={{ fontSize: '0.85rem' }}>Filter by Genre:</span>
        </div>
        <div style={styles.genreTagsWrapper}>
          <button
            onClick={() => setSelectedGenre('')}
            style={{
              ...styles.filterTag,
              backgroundColor: selectedGenre === '' ? 'var(--accent-crimson)' : 'rgba(255, 255, 255, 0.06)',
              color: selectedGenre === '' ? '#fff' : 'var(--text-secondary)',
            }}
          >
            All Genres ({recommendations.length})
          </button>
          {genresList.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGenre(g === selectedGenre ? '' : g)}
              style={{
                ...styles.filterTag,
                backgroundColor: selectedGenre === g ? 'var(--accent-crimson)' : 'rgba(255, 255, 255, 0.06)',
                color: selectedGenre === g ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations Grid */}
      {loading ? (
        <div style={styles.grid}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredRecs.length > 0 ? (
        <div style={styles.grid}>
          {filteredRecs.map((movie) => (
            <div key={movie.tmdb_id} style={styles.cardWrapper}>
              <MovieCard movie={movie} matchScore={movie.final_score} />
              {/* Score Breakdown Pill */}
              <div style={styles.scorePill}>
                <div style={styles.scoreRow}>
                  <span>Total Score:</span>
                  <strong style={{ color: 'var(--accent-gold)' }}>
                    {movie.final_score?.toFixed(4)}
                  </strong>
                </div>
                <div style={styles.scoreSub}>
                  <span>Content: {movie.content_score?.toFixed(2)}</span>
                  <span>Pref: {movie.preference_score?.toFixed(2)}</span>
                  <span>Rating: {movie.rating_score?.toFixed(2)}</span>
                </div>
                {movie.explanation && (
                  <div style={styles.explanationText}>
                    <Info size={12} color="var(--accent-cyan)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{movie.explanation}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={styles.emptyState}>
          <p>No recommendations match the selected filter.</p>
        </div>
      )}
    </div>
  );
};

const styles = {
  header: {
    marginBottom: '2rem',
  },
  badgeWrapper: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    border: '1px solid rgba(229, 9, 20, 0.25)',
    padding: '4px 10px',
    borderRadius: 'var(--radius-full)',
    marginBottom: '0.8rem',
  },
  headerBadge: {
    fontSize: '0.72rem',
    fontWeight: 700,
    color: 'var(--accent-crimson)',
    letterSpacing: '0.04em',
  },
  title: {
    fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)',
    color: '#fff',
    marginBottom: '0.6rem',
  },
  description: {
    fontSize: '0.92rem',
    color: 'var(--text-secondary)',
    maxWidth: '820px',
    lineHeight: 1.6,
  },
  filterBar: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    padding: '1.2rem',
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    marginBottom: '2rem',
  },
  genreTagsWrapper: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  filterTag: {
    padding: '0.35rem 0.8rem',
    borderRadius: 'var(--radius-full)',
    fontSize: '0.78rem',
    fontWeight: 600,
    border: '1px solid var(--border-subtle)',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '1.5rem',
  },
  cardWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  scorePill: {
    backgroundColor: 'rgba(16, 18, 26, 0.9)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.6rem',
    fontSize: '0.75rem',
  },
  scoreRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontWeight: 600,
    color: '#fff',
    marginBottom: '4px',
  },
  scoreSub: {
    display: 'flex',
    justifyContent: 'space-between',
    color: 'var(--text-muted)',
    fontSize: '0.7rem',
  },
  explanationText: {
    display: 'flex',
    gap: '4px',
    color: 'var(--text-secondary)',
    fontSize: '0.7rem',
    lineHeight: 1.35,
    marginTop: '6px',
    paddingTop: '6px',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-muted)',
  },
};
