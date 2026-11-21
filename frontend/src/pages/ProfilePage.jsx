import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Calendar,
  ThumbsUp,
  Bookmark,
  Star,
  Activity,
  LogOut,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ColdStartModal } from '../components/ColdStartModal';

export const ProfilePage = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const fetchStats = async () => {
      try {
        const res = await authApi.getProfileStats();
        setStats(res);
      } catch (err) {
        console.error('Error fetching user stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const counts = stats?.counts || {
    total_interactions: 0,
    likes: 0,
    dislikes: 0,
    watched: 0,
    ratings: 0,
    watchlist: 0,
    average_rating_given: 0,
  };

  const topGenres = stats?.genre_preferences?.slice(0, 6) || [];
  const maxScore = Math.max(...topGenres.map((g) => g.score), 1);

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem 5rem' }}>
      {/* Profile Header */}
      <div style={styles.headerCard}>
        <div style={styles.avatarLarge}>
          {user?.name?.charAt(0).toUpperCase() || 'U'}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '1.8rem', color: '#fff', marginBottom: '4px' }}>{user?.name}</h1>
          <div style={styles.userMeta}>
            <span style={styles.metaItem}>
              <Mail size={14} />
              {user?.email}
            </span>
            {stats?.joined_at && (
              <span style={styles.metaItem}>
                <Calendar size={14} />
                Member since {new Date(stats.joined_at).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <button
            onClick={() => setModalOpen(true)}
            className="btn btn-primary"
            style={{ fontSize: '0.85rem', padding: '0.55rem 1rem' }}
          >
            <Sparkles size={15} />
            Calibrate Taste
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="btn btn-secondary"
            style={{ fontSize: '0.85rem', padding: '0.55rem 1rem' }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </div>

      {/* Database Statistics Overview */}
      <h2 style={styles.sectionHeading}>Real Activity & Interaction Metrics</h2>
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <ThumbsUp size={20} color="var(--accent-crimson)" />
          </div>
          <div>
            <div style={styles.statValue}>{counts.likes}</div>
            <div style={styles.statLabel}>Liked Titles</div>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <Bookmark size={20} color="var(--accent-gold)" />
          </div>
          <div>
            <div style={styles.statValue}>{counts.watchlist}</div>
            <div style={styles.statLabel}>In Watchlist</div>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <Star size={20} color="var(--accent-gold)" />
          </div>
          <div>
            <div style={styles.statValue}>{counts.ratings}</div>
            <div style={styles.statLabel}>
              Ratings (Avg: {counts.average_rating_given}/10)
            </div>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <Activity size={20} color="var(--accent-cyan)" />
          </div>
          <div>
            <div style={styles.statValue}>{counts.total_interactions}</div>
            <div style={styles.statLabel}>Total Feedback Events</div>
          </div>
        </div>
      </div>

      {/* Two Column Section: Inferred Genre Preferences & Recent Activity */}
      <div style={styles.twoCol}>
        {/* Genre Preference Weights */}
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <Sparkles size={18} color="var(--accent-gold)" />
            <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>
              Inferred Genre Preference Vector
            </h3>
          </div>
          <p style={styles.panelDesc}>
            Calculated by applying action weights (Like: +1.0, Dislike: -1.0, Skip: -0.25, Rating ≥7: +1.0)
            across metadata genres of movies you engaged with.
          </p>

          {topGenres.length > 0 ? (
            <div style={styles.genresList}>
              {topGenres.map((item, idx) => {
                const widthPercent = Math.min(100, Math.max(10, (item.score / maxScore) * 100));
                return (
                  <div key={idx} style={styles.genreBarItem}>
                    <div style={styles.genreBarLabel}>
                      <span>{item.genre}</span>
                      <strong style={{ color: item.score >= 0 ? 'var(--accent-gold)' : '#ff4757' }}>
                        {item.score > 0 ? `+${item.score}` : item.score}
                      </strong>
                    </div>
                    <div style={styles.progressBarBg}>
                      <div
                        style={{
                          ...styles.progressBarFill,
                          width: `${widthPercent}%`,
                          backgroundColor:
                            idx === 0
                              ? 'var(--accent-crimson)'
                              : idx === 1
                              ? 'var(--accent-gold)'
                              : 'var(--accent-cyan)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>
              No genre interactions recorded yet. Like or rate movies to build your custom preference vector!
            </div>
          )}
        </div>

        {/* Recent Activity Log */}
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <TrendingUp size={18} color="var(--accent-cyan)" />
            <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Recent Interaction Stream</h3>
          </div>
          <p style={styles.panelDesc}>
            Real relational database records connecting your user ID to movie entities.
          </p>

          {stats?.recent_activity?.length > 0 ? (
            <div style={styles.activityList}>
              {stats.recent_activity.map((act) => (
                <div key={act.id} style={styles.activityItem}>
                  <div style={styles.activityBadge}>
                    {act.action.toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={styles.activityTitle}>{act.movie_title || `Movie #${act.tmdb_id}`}</div>
                    <div style={styles.activityDate}>
                      {new Date(act.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>
              No recent activity found. Start exploring and interacting with films!
            </div>
          )}
        </div>
      </div>

      <ColdStartModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={() => {
          authApi.getProfileStats().then(setStats).catch(() => {});
        }}
      />
    </div>
  );
};

const styles = {
  headerCard: {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    padding: '2rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1.8rem',
    marginBottom: '2.5rem',
    flexWrap: 'wrap',
  },
  avatarLarge: {
    width: '76px',
    height: '76px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent-crimson), #ff4757)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2rem',
    fontWeight: 800,
    color: '#fff',
    boxShadow: '0 4px 20px var(--accent-crimson-glow)',
  },
  userMeta: {
    display: 'flex',
    gap: '1.2rem',
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    flexWrap: 'wrap',
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  sectionHeading: {
    fontSize: '1.3rem',
    color: '#fff',
    marginBottom: '1rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.2rem',
    marginBottom: '2.5rem',
  },
  statCard: {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    padding: '1.2rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  statIconWrapper: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: '1.5rem',
    fontWeight: 800,
    color: '#fff',
    lineHeight: 1.1,
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
    gap: '1.8rem',
  },
  panel: {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    padding: '1.8rem',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '0.5rem',
  },
  panelDesc: {
    fontSize: '0.82rem',
    color: 'var(--text-muted)',
    lineHeight: 1.5,
    marginBottom: '1.5rem',
  },
  genresList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  genreBarItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  genreBarLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    color: '#fff',
  },
  progressBarBg: {
    height: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 'var(--radius-full)',
    transition: 'width 0.4s ease',
  },
  activityList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  activityItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.8rem',
    padding: '0.7rem',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-subtle)',
  },
  activityBadge: {
    fontSize: '0.68rem',
    fontWeight: 700,
    padding: '2px 6px',
    borderRadius: '4px',
    backgroundColor: 'rgba(229, 9, 20, 0.15)',
    color: 'var(--accent-crimson)',
    border: '1px solid rgba(229, 9, 20, 0.3)',
  },
  activityTitle: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#fff',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  activityDate: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
};
