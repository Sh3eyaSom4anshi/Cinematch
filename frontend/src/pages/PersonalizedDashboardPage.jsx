import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Sliders, Film, Heart, Compass, Star, User } from 'lucide-react';
import { recommendationsApi } from '../api/recommendations';
import { useAuth } from '../context/AuthContext';
import { MovieRow } from '../components/MovieRow';
import { MovieRowSkeleton } from '../components/Skeleton';
import { ColdStartModal } from '../components/ColdStartModal';

export const PersonalizedDashboardPage = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const fetchDashboard = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await recommendationsApi.getDashboard();
      setDashboardData(data);
    } catch (err) {
      console.error('Error fetching personalized dashboard:', err);
      setError('Unable to load your personalized dashboard. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="container" style={styles.authPromptContainer}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={styles.authPromptCard}
        >
          <div style={styles.iconCircle}>
            <Sparkles size={36} color="var(--accent-crimson)" />
          </div>
          <h1 style={styles.promptTitle}>Unlock Your Personalized Movie Dashboard</h1>
          <p style={styles.promptText}>
            Sign in to access your CineMatch taste profile, collaborative filtering recommendations,
            genre preference vectors, and curated discovery rails.
          </p>
          <div style={styles.promptBtns}>
            <button onClick={() => navigate('/login')} className="btn btn-primary" style={{ padding: '0.75rem 2rem' }}>
              Sign In to Your Account
            </button>
            <button onClick={() => navigate('/register')} className="btn btn-secondary" style={{ padding: '0.75rem 1.8rem' }}>
              Create Free Account
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const topGenres = dashboardData?.top_genres || [];

  return (
    <div className="container" style={styles.page}>
      {/* Header Profile & Taste DNA */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        style={styles.dashboardHero}
      >
        <div style={styles.heroLeft}>
          <div style={styles.userBadgeRow}>
            <div style={styles.avatarLarge}>
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div>
              <h1 style={styles.welcomeTitle}>
                Welcome back, {user?.name?.split(' ')[0] || 'Cinephile'}
              </h1>
              <p style={styles.welcomeSubtitle}>
                Your personalized movie discovery dashboard tailored to your viewing tastes and preferences.
              </p>
            </div>
          </div>

          {/* Taste Vector Pills */}
          {topGenres.length > 0 && (
            <div style={styles.tasteVectorWrap}>
              <span style={styles.tasteLabel}>YOUR TASTE VECTOR:</span>
              <div style={styles.genrePills}>
                {topGenres.map((g) => (
                  <div key={g.genre} style={styles.tastePill}>
                    <span style={styles.tastePillName}>{g.genre}</span>
                    <span style={styles.tastePillScore}>{g.score > 0 ? `+${g.score}` : g.score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={styles.heroRight}>
          <button
            onClick={() => setOnboardingOpen(true)}
            className="btn btn-secondary"
            style={{ padding: '0.7rem 1.3rem' }}
          >
            <Sliders size={16} />
            Calibrate Taste Preferences
          </button>
        </div>
      </motion.div>

      {/* 5 Dedicated Personalized Rails */}
      {loading ? (
        <div style={{ marginTop: '2rem' }}>
          <MovieRowSkeleton />
          <MovieRowSkeleton />
          <MovieRowSkeleton />
        </div>
      ) : error && !dashboardData ? (
        <div className="empty-state-box" style={{ marginTop: '2rem' }}>
          <h3>Unable to Load Dashboard</h3>
          <p style={{ marginBottom: '1.25rem' }}>{error}</p>
          <button onClick={fetchDashboard} className="btn btn-primary" style={{ margin: '0 auto' }}>
            Retry Dashboard
          </button>
        </div>
      ) : (
        <div style={{ marginTop: '1.5rem' }}>
          {/* Rail 1: Recommended For You */}
          {dashboardData?.recommended_for_you?.length > 0 && (
            <MovieRow
              title="Recommended For You"
              subtitle="Movies handpicked specifically for your cinematic taste"
              movies={dashboardData.recommended_for_you}
            />
          )}

          {/* Rail 2: Because You Watched */}
          {dashboardData?.because_you_watched?.movies?.length > 0 && (
            <MovieRow
              title={`Because You Explored "${dashboardData.because_you_watched.source_title || 'Top Titles'}"`}
              subtitle="More titles inspired by movies you recently explored"
              movies={dashboardData.because_you_watched.movies}
            />
          )}

          {/* Rail 3: Based on Your Taste */}
          {dashboardData?.based_on_taste?.movies?.length > 0 && (
            <MovieRow
              title={`Based on Your Taste in ${dashboardData.based_on_taste.leading_genre || 'Cinema'}`}
              subtitle="Top selections based on your favorite genre"
              movies={dashboardData.based_on_taste.movies}
            />
          )}

          {/* Rail 4: Trending in Your Favourite Genres */}
          {dashboardData?.trending_in_genres?.length > 0 && (
            <MovieRow
              title="Trending in Your Favourite Genres"
              subtitle="High-rated and popular films matching your top genres"
              movies={dashboardData.trending_in_genres}
            />
          )}

          {/* Rail 5: Continue Exploring */}
          {dashboardData?.continue_exploring?.length > 0 && (
            <MovieRow
              title="Hidden Gems & Discoveries for You"
              subtitle="Critically acclaimed titles and gems tailored to broaden your horizons"
              movies={dashboardData.continue_exploring}
            />
          )}
        </div>
      )}

      {/* Cold-Start Customizer Modal */}
      <ColdStartModal
        isOpen={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onComplete={fetchDashboard}
      />
    </div>
  );
};

const styles = {
  page: {
    paddingTop: '1.5rem',
    paddingBottom: '4rem',
  },
  authPromptContainer: {
    padding: '4rem 1.5rem',
    display: 'flex',
    justifyContent: 'center',
  },
  authPromptCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-hover)',
    borderRadius: '16px',
    padding: '3rem 2rem',
    maxWidth: '580px',
    textAlign: 'center',
    boxShadow: 'var(--shadow-lg)',
  },
  iconCircle: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    backgroundColor: 'rgba(229, 9, 20, 0.12)',
    border: '1px solid rgba(229, 9, 20, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem auto',
  },
  promptTitle: {
    fontSize: '1.6rem',
    fontWeight: 700,
    color: '#fff',
    marginBottom: '0.75rem',
  },
  promptText: {
    fontSize: '0.95rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    marginBottom: '2rem',
  },
  promptBtns: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  dashboardHero: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '16px',
    padding: '1.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1.5rem',
    flexWrap: 'wrap',
    boxShadow: 'var(--shadow-md)',
  },
  heroLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  userBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  avatarLarge: {
    width: '54px',
    height: '54px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent-crimson), #8a2be2)',
    color: '#fff',
    fontWeight: 800,
    fontSize: '1.4rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 4px 14px rgba(229, 9, 20, 0.35)',
  },
  welcomeTitle: {
    fontSize: '1.5rem',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  welcomeSubtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    marginTop: '2px',
    maxWidth: '540px',
  },
  tasteVectorWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  tasteLabel: {
    fontSize: '0.7rem',
    fontWeight: 800,
    color: 'var(--text-muted)',
    letterSpacing: '0.05em',
  },
  genrePills: {
    display: 'flex',
    gap: '0.45rem',
    flexWrap: 'wrap',
  },
  tastePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '20px',
    padding: '0.2rem 0.65rem',
    fontSize: '0.78rem',
  },
  tastePillName: {
    color: '#fff',
    fontWeight: 600,
  },
  tastePillScore: {
    color: 'var(--accent-gold)',
    fontWeight: 700,
    fontSize: '0.72rem',
  },
  heroRight: {
    display: 'flex',
    alignItems: 'center',
  },
};
