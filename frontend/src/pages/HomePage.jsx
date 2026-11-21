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
  const [activeGenreTab, setActiveGenreTab] = useState('action');

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const catsRes = await moviesApi.getCategories();
        setCategories(catsRes);
      } catch (err) {
        console.error('Error loading homepage data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, [isAuthenticated]);

  const featuredMovie = categories?.hero_spotlight?.[0] || categories?.trending?.[0];
  const genresMap = categories?.explore_by_genre || {};
  const genreKeys = Object.keys(genresMap);

  return (
    <div style={styles.page}>
      {/* 1. HERO SPOTLIGHT */}
      {loading ? (
        <div style={{ height: '62vh', backgroundColor: '#0a0b0e' }} />
      ) : (
        <HeroBanner movie={featuredMovie} />
      )}

      <div className="container" style={styles.contentContainer}>
        {loading ? (
          <>
            <MovieRowSkeleton />
            <MovieRowSkeleton />
            <MovieRowSkeleton />
          </>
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

                {genresMap[activeGenreTab] && (
                  <MovieRow
                    title={`${activeGenreTab.charAt(0).toUpperCase() + activeGenreTab.slice(1)} Highlights`}
                    subtitle={`Top rated and popular ${activeGenreTab} films`}
                    movies={genresMap[activeGenreTab]}
                  />
                )}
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
