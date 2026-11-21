import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Trash2, Film, Plus } from 'lucide-react';
import { watchlistApi } from '../api/userActions';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MovieCard } from '../components/MovieCard';

export const WatchlistPage = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchWatchlist = async () => {
    setLoading(true);
    try {
      const res = await watchlistApi.getWatchlist();
      setWatchlist(res.watchlist || []);
    } catch (err) {
      console.error('Error fetching watchlist:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    fetchWatchlist();
  }, [isAuthenticated]);

  const handleRemove = async (tmdbId, title) => {
    try {
      await watchlistApi.removeFromWatchlist(tmdbId);
      setWatchlist((prev) => prev.filter((item) => item.tmdb_id !== tmdbId));
      showToast(`Removed "${title}" from watchlist`, 'info');
    } catch {
      showToast('Failed to remove from watchlist', 'error');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container" style={styles.authPrompt}>
        <div style={styles.iconCircle}>
          <Bookmark size={36} color="var(--accent-gold)" />
        </div>
        <h2 style={{ fontSize: '1.8rem', color: '#fff', marginBottom: '0.6rem' }}>
          Your Watchlist is Waiting
        </h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '460px', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          Sign in or create an account to save movies, organize your custom queue, and refine your AI recommendation profile.
        </p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/login" className="btn btn-primary">
            Sign In
          </Link>
          <Link to="/register" className="btn btn-secondary">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem 5rem' }}>
      <div style={styles.header}>
        <div>
          <h1 style={{ fontSize: '2rem', color: '#fff' }}>My Watchlist</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved to your personal queue
          </p>
        </div>
        <Link to="/" className="btn btn-secondary" style={{ fontSize: '0.85rem' }}>
          <Plus size={16} />
          Explore More Movies
        </Link>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>Loading your queue...</div>
      ) : watchlist.length > 0 ? (
        <div style={styles.grid}>
          {watchlist.map((item) => {
            const movie = item.movie || { tmdb_id: item.tmdb_id, title: 'Saved Movie' };
            return (
              <div key={item.id} style={styles.cardContainer}>
                <MovieCard movie={movie} />
                <button
                  onClick={() => handleRemove(item.tmdb_id, movie.title)}
                  style={styles.removeBtn}
                  title="Remove from Watchlist"
                >
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={styles.emptyState}>
          <Film size={48} color="var(--text-muted)" />
          <h3 style={{ color: '#fff', fontSize: '1.25rem', marginTop: '1rem' }}>
            Your Watchlist is Empty
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0.5rem 0 1.5rem', lineHeight: 1.5 }}>
            Explore our curated discovery catalog or search 599+ international movies and bookmark titles you want to watch.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Trending Movies
          </Link>
        </div>
      )}
    </div>
  );
};

const styles = {
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '2rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  authPrompt: {
    padding: '6rem 1.5rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  iconCircle: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    backgroundColor: 'rgba(245, 197, 24, 0.1)',
    border: '1px solid rgba(245, 197, 24, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1.2rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '1.5rem',
  },
  cardContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  removeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.4rem',
    fontSize: '0.75rem',
    color: '#ff4757',
    backgroundColor: 'rgba(255, 71, 87, 0.08)',
    border: '1px solid rgba(255, 71, 87, 0.2)',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'background var(--transition-fast)',
  },
  emptyState: {
    padding: '5rem 2rem',
    textAlign: 'center',
    backgroundColor: 'var(--bg-card)',
    borderRadius: 'var(--radius-lg)',
    border: '1px dashed var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    margin: '1rem 0',
  },
};
