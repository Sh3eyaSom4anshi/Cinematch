import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { moviesApi } from '../api/movies';
import { recommendationsApi } from '../api/recommendations';
import { useAuth } from '../context/AuthContext';
import { HeroBanner } from '../components/HeroBanner';
import { MovieRow } from '../components/MovieRow';
import { MovieRowSkeleton } from '../components/Skeleton';
import { Sparkles, Film, Award, Flame, Compass, Heart } from 'lucide-react';

export const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeGenreTab, setActiveGenreTab] = useState('action');

  const fetchHomeData = async () => {
    setLoading(true);
    setError(null);
    try {
      const catsRes = await moviesApi.getCategories();
      if (catsRes && typeof catsRes === 'object' && Object.keys(catsRes).length > 0) {
        setCategories(catsRes);
        return;
      }
      throw new Error('Empty category response');
    } catch (err) {
      console.warn('Primary discovery feed request failed, trying fallback movies list:', err);
      // Fallback: fetch general movies catalog so home is NEVER empty!
      try {
        const fallbackRes = await moviesApi.getMovies({ limit: 40 });
        const list = fallbackRes?.results || (Array.isArray(fallbackRes) ? fallbackRes : []);
        if (list && list.length > 0) {
          setCategories({
            hero_spotlight: list.slice(0, 5),
            trending: list.slice(0, 16),
            top_rated: list.slice(5, 21),
            popular: list.slice(10, 26),
            highest_rated: list.slice(5, 21),
            recently_released: list.slice(15, 31),
            recommended_for_you: list.slice(0, 16),
            hidden_gems: list.slice(20, 36),
            explore_by_genre: {
              action: list.filter((m) => m.genres?.includes('Action')).slice(0, 12),
              drama: list.filter((m) => m.genres?.includes('Drama')).slice(0, 12),
              scifi: list.filter((m) => m.genres?.includes('Sci-Fi') || m.genres?.includes('Science Fiction')).slice(0, 12),
            },
          });
          return;
        }
      } catch (fallbackErr) {
        console.error('Fallback movie fetch also failed:', fallbackErr);
      }
      setError('Unable to load movies. Please check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, [isAuthenticated]);

  const featuredMovie =
    categories?.hero_spotlight?.[0] ||
    categories?.trending?.[0] ||
    categories?.popular?.[0] ||
    categories?.highest_rated?.[0];
  const genresMap = categories?.explore_by_genre || {};
  const genreKeys = Object.keys(genresMap);

  return (
    <div style={styles.page}>
      {/* 1. HERO SPOTLIGHT */}
      {loading ? (
        <div style={{ height: '55vh', backgroundColor: '#0a0b0e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="skeleton" style={{ width: '92%', height: '85%', borderRadius: '12px' }} />
        </div>
      ) : (
        featuredMovie && <HeroBanner movie={featuredMovie} />
      )}

      <div className="container" style={styles.contentContainer}>
        {loading ? (
          <>
            <MovieRowSkeleton />
            <MovieRowSkeleton />
            <MovieRowSkeleton />
          </>
        ) : error && !categories ? (
          <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
            <div
              style={{
                backgroundColor: 'rgba(229, 9, 20, 0.08)',
                border: '1px solid rgba(229, 9, 20, 0.3)',
                borderRadius: '12px',
                padding: '2.5rem 1.5rem',
                maxWidth: '520px',
                margin: '0 auto',
              }}
            >
              <Film size={44} color="var(--accent-crimson)" style={{ margin: '0 auto 1rem auto' }} />
              <h3 style={{ color: '#fff', fontSize: '1.25rem', marginBottom: '0.5rem', fontWeight: 700 }}>
                Unable to load movie catalogue
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                {error}
              </p>
              <button onClick={fetchHomeData} className="btn btn-primary" style={{ margin: '0 auto' }}>
                Retry Loading Movies
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 2. TRENDING NOW */}
            {categories?.trending && categories.trending.length > 0 && (
              <MovieRow
                title="Trending Now"
                subtitle="High-velocity titles currently capturing viewer attention"
                movies={categories.trending}
              />
            )}

            {/* 3. RECOMMENDED FOR YOU */}
            {categories?.recommended_for_you && categories.recommended_for_you.length > 0 && (
              <MovieRow
                title={isAuthenticated ? "Recommended For You" : "Featured Curations"}
                subtitle={
                  isAuthenticated
                    ? "Handpicked movies aligned with your personal taste"
                    : "Top trending titles and acclaimed global favorites"
                }
                movies={categories.recommended_for_you}
              />
            )}

            {/* 4. BECAUSE YOU WATCHED */}
            {categories?.because_you_watched?.movies && categories.because_you_watched.movies.length > 0 && (
              <MovieRow
                title={`Because You Explored "${categories.because_you_watched.source_movie_title || 'Acclaimed Classics'}"`}
                subtitle="More titles like your recent favorites"
                movies={categories.because_you_watched.movies}
              />
            )}

            {/* 5. POPULAR ON CINEMATCH */}
            {categories?.popular && categories.popular.length > 0 && (
              <MovieRow
                title="Popular on CineMatch"
                subtitle="All-time user favorites with over 100,000+ ratings"
                movies={categories.popular}
              />
            )}

            {/* 6. HIGHEST RATED (IMDb >= 8.0) */}
            {categories?.highest_rated && categories.highest_rated.length > 0 && (
              <MovieRow
                title="Highest Rated on IMDb"
                subtitle="Masterpieces holding an official 8.0+ rating and critical acclaim"
                movies={categories.highest_rated}
              />
            )}

            {/* 7. HIDDEN GEMS */}
            {categories?.hidden_gems && categories.hidden_gems.length > 0 && (
              <MovieRow
                title="Hidden Gems & Overlooked Masterpieces"
                subtitle="Exceptional movies (IMDb 7.8+) that deserve wider discovery"
                movies={categories.hidden_gems}
              />
            )}

            {/* 8. RECENTLY RELEASED */}
            {categories?.recently_released && categories.recently_released.length > 0 && (
              <MovieRow
                title="Recently Released (2020 - Present)"
                subtitle="Modern cinema and contemporary releases"
                movies={categories.recently_released}
              />
            )}

            {/* 9. EXPLORE BY GENRE (Interactive Tabbed Rail) */}
            {genreKeys.length > 0 && (
              <div style={styles.genreSection}>
                <div style={styles.genreHeader}>
                  <div>
                    <h2 style={styles.sectionHeading}>Explore By Genre</h2>
                    <p style={styles.sectionSubtitle}>Browse the catalogue by specific cinematic styles</p>
                  </div>
                  <div style={styles.genreTabs}>
                    {genreKeys.map((gKey) => (
                      <button
                        key={gKey}
                        onClick={() => setActiveGenreTab(gKey)}
                        style={{
                          ...styles.genreTabBtn,
                          backgroundColor: activeGenreTab === gKey ? 'var(--accent-crimson)' : 'rgba(255, 255, 255, 0.05)',
                          color: activeGenreTab === gKey ? '#fff' : 'var(--text-secondary)',
                          borderColor: activeGenreTab === gKey ? 'var(--accent-crimson)' : 'var(--border-subtle)',
                        }}
                      >
                        {gKey.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const effectiveTab = genresMap[activeGenreTab] ? activeGenreTab : genreKeys[0];
                  const tabMovies = genresMap[effectiveTab];
                  if (!tabMovies || tabMovies.length === 0) return null;
                  return (
                    <MovieRow
                      title={`${effectiveTab.charAt(0).toUpperCase() + effectiveTab.slice(1)} Highlights`}
                      subtitle={`Top rated and popular ${effectiveTab} films`}
                      movies={tabMovies}
                    />
                  );
                })()}
              </div>
            )}

            {/* 10. POPULAR AMONG MOVIELENS USERS */}
            {categories?.popular_among_users && categories.popular_among_users.length > 0 && (
              <MovieRow
                title="Community Favorites"
                subtitle="Top-rated movies loved by viewers worldwide"
                movies={categories.popular_among_users}
              />
            )}

            {/* 11. REGIONAL & INTERNATIONAL CINEMA */}
            {categories?.continue_discovering?.indian_cinema && categories.continue_discovering.indian_cinema.length > 0 && (
              <MovieRow
                title="Indian Cinema Spotlight"
                subtitle="Bollywood, Tollywood, Kollywood, Mollywood & Marathi films"
                movies={categories.continue_discovering.indian_cinema}
              />
            )}

            {categories?.continue_discovering?.korean_cinema && categories.continue_discovering.korean_cinema.length > 0 && (
              <MovieRow
                title="Korean Cinema (K-Drama & Film)"
                subtitle="Critically acclaimed cinema from South Korea"
                movies={categories.continue_discovering.korean_cinema}
              />
            )}

            {categories?.continue_discovering?.international_cinema && categories.continue_discovering.international_cinema.length > 0 && (
              <MovieRow
                title="International World Cinema"
                subtitle="Award-winning cinema from Japan, France, Spain, Germany & Italy"
                movies={categories.continue_discovering.international_cinema}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

const styles = {
  page: {
    paddingBottom: '4rem',
  },
  contentContainer: {
    position: 'relative',
    zIndex: 2,
    marginTop: '-1rem',
  },
  genreSection: {
    margin: '2.5rem 0 1rem 0',
  },
  genreHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginBottom: '1rem',
    padding: '0 0.5rem',
  },
  sectionHeading: {
    fontSize: '1.35rem',
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  sectionSubtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  genreTabs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  genreTabBtn: {
    padding: '0.4rem 0.9rem',
    borderRadius: '20px',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
    border: '1px solid',
    transition: 'all 0.15s ease',
  },
};
