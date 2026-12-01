import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Film, Sparkles, Compass, Bookmark, User, LogOut, X, Star, Clock, Flame, BarChart2, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { moviesApi } from '../api/movies';
import { MoviePoster } from './MoviePoster';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [popularSearches, setPopularSearches] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Load popular searches once
  useEffect(() => {
    moviesApi.getPopularSearches().then((res) => {
      setPopularSearches(res.searches || []);
    }).catch(() => {});
  }, []);

  // Load recent searches if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      moviesApi.getRecentSearches().then((res) => {
        setRecentSearches(res.searches || []);
      }).catch(() => {});
    }
  }, [isAuthenticated, location.pathname]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search-as-you-type autocomplete
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await moviesApi.autocomplete(query, 8);
        setResults(res.results || []);
        setShowDropdown(true);
      } catch (err) {
        console.error('Autocomplete error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on route change
  useEffect(() => {
    setShowDropdown(false);
    setQuery('');
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSelectMovie = (id) => {
    setShowDropdown(false);
    setQuery('');
    navigate(`/movie/${id}`);
  };

  const handlePillClick = (searchTerm) => {
    setQuery(searchTerm);
    setShowDropdown(false);
    navigate(`/recommendations?q=${encodeURIComponent(searchTerm)}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowDropdown(false);
      if (results.length > 0) {
        handleSelectMovie(results[0].tmdb_id || results[0].id);
      } else {
        navigate(`/recommendations?q=${encodeURIComponent(query)}`);
      }
    }
  };

  return (
    <nav style={styles.nav}>
      <div className="container" style={styles.navContainer}>
        {/* Brand Logo */}
        <Link to="/" style={styles.brand}>
          <div style={styles.brandIcon}>
            <Film size={22} color="#fff" />
          </div>
          <div style={styles.brandText}>
            <span style={{ color: '#fff', fontWeight: 800 }}>CINE</span>
            <span style={{ color: 'var(--accent-crimson)', fontWeight: 800 }}>MATCH</span>
            <span style={styles.brandBadge}>IMDb × NETFLIX</span>
          </div>
        </Link>

        {/* Navigation Links */}
        <div className="desktop-nav-links" style={styles.navLinks}>
          <Link
            to="/"
            style={{
              ...styles.navLink,
              color: location.pathname === '/' ? '#fff' : 'var(--text-secondary)',
              borderBottom: location.pathname === '/' ? '2px solid var(--accent-crimson)' : 'none',
            }}
          >
            Home
          </Link>
          <Link
            to="/dashboard"
            style={{
              ...styles.navLink,
              color: location.pathname === '/dashboard' ? '#fff' : 'var(--text-secondary)',
              borderBottom: location.pathname === '/dashboard' ? '2px solid var(--accent-crimson)' : 'none',
            }}
          >
            Dashboard
          </Link>
          <Link
            to="/mood"
            style={{
              ...styles.navLink,
              color: location.pathname.includes('/mood') ? '#fff' : 'var(--text-secondary)',
              borderBottom: location.pathname.includes('/mood') ? '2px solid var(--accent-crimson)' : 'none',
            }}
          >
            Mood & Context
          </Link>
          <Link
            to="/about"
            style={{
              ...styles.navLink,
              color: location.pathname === '/about' || location.pathname === '/analytics' ? '#fff' : 'var(--text-secondary)',
              borderBottom: location.pathname === '/about' || location.pathname === '/analytics' ? '2px solid var(--accent-crimson)' : 'none',
            }}
          >
            About Us
          </Link>
          <Link
            to="/contact"
            style={{
              ...styles.navLink,
              color: location.pathname === '/contact' || location.pathname === '/contact-us' ? '#fff' : 'var(--text-secondary)',
              borderBottom: location.pathname === '/contact' || location.pathname === '/contact-us' ? '2px solid var(--accent-crimson)' : 'none',
            }}
          >
            Contact Us
          </Link>
          {isAuthenticated && (
            <Link
              to="/watchlist"
              style={{
                ...styles.navLink,
                color: location.pathname === '/watchlist' ? '#fff' : 'var(--text-secondary)',
                borderBottom: location.pathname === '/watchlist' ? '2px solid var(--accent-crimson)' : 'none',
              }}
            >
              Watchlist
            </Link>
          )}
        </div>

        {/* Autocomplete Search Bar */}
        <div ref={searchRef} style={styles.searchWrapper}>
          <form onSubmit={handleSearchSubmit} style={styles.searchForm}>
            <Search size={17} color="var(--text-muted)" style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by title, actor, director..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              style={styles.searchInput}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                }}
                style={styles.clearBtn}
              >
                <X size={15} color="var(--text-muted)" />
              </button>
            )}
          </form>

          {/* Autocomplete & Suggestions Dropdown */}
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                style={styles.dropdown}
              >
                {/* Real-time search matches */}
                {results.length > 0 ? (
                  <div style={styles.resultsList}>
                    <div style={styles.dropdownSectionLabel}>MATCHING TITLES</div>
                    {results.map((movie) => (
                      <div
                        key={movie.id}
                        onClick={() => handleSelectMovie(movie.tmdb_id || movie.id)}
                        style={styles.resultItem}
                      >
                        <div style={{ width: '34px', height: '51px', flexShrink: 0 }}>
                          <MoviePoster movie={movie} size="thumb" showInfo={false} />
                        </div>
                        <div style={styles.resultMeta}>
                          <span style={styles.resultTitle}>{movie.title}</span>
                          <div style={styles.resultSub}>
                            {movie.release_year && <span>{movie.release_year}</span>}
                            {movie.imdb_rating && (
                              <span style={styles.imdbPill}>
                                <Star size={10} fill="#f5c518" color="#f5c518" />
                                {movie.imdb_rating.toFixed(1)}
                              </span>
                            )}
                            {movie.genres && movie.genres.length > 0 && (
                              <span style={styles.genreList}>• {movie.genres.join(', ')}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : query.trim() ? (
                  <div style={styles.noResults}>
                    {isSearching ? 'Searching catalogue...' : `No movies found matching "${query}"`}
                  </div>
                ) : (
                  /* When search is empty: show Popular & Recent searches */
                  <div style={styles.suggestionPanel}>
                    {recentSearches.length > 0 && (
                      <div style={styles.suggestionSection}>
                        <div style={styles.suggestionTitle}>
                          <Clock size={13} color="var(--text-muted)" />
                          <span>Recent Searches</span>
                        </div>
                        <div style={styles.pillsRow}>
                          {recentSearches.slice(0, 5).map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handlePillClick(s.query)}
                              style={styles.pill}
                            >
                              {s.query}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {popularSearches.length > 0 && (
                      <div style={styles.suggestionSection}>
                        <div style={styles.suggestionTitle}>
                          <Flame size={13} color="var(--accent-crimson)" />
                          <span>Popular Searches</span>
                        </div>
                        <div style={styles.pillsRow}>
                          {popularSearches.slice(0, 8).map((term, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handlePillClick(term)}
                              style={styles.pill}
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Account Actions */}
        <div style={styles.authActions}>
          {isAuthenticated ? (
            <div style={styles.userMenu}>
              <Link to="/profile" style={styles.userProfileLink}>
                <div style={styles.avatar}>
                  {user?.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <span style={styles.userName}>{user?.name?.split(' ')[0] || 'User'}</span>
              </Link>
              <button
                onClick={logout}
                style={styles.logoutBtn}
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={styles.guestButtons}>
              <Link to="/login" className="btn btn-secondary" style={{ padding: '0.45rem 0.95rem', fontSize: '0.85rem' }}>
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}>
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="mobile-nav-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            style={styles.mobileToggleBtn}
          >
            {mobileMenuOpen ? <X size={22} color="#fff" /> : <Menu size={22} color="#fff" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mobile-nav-drawer"
            style={styles.mobileDrawer}
          >
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                ...styles.mobileNavLink,
                color: location.pathname === '/' ? 'var(--accent-crimson)' : '#fff',
              }}
            >
              Home
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                ...styles.mobileNavLink,
                color: location.pathname === '/dashboard' ? 'var(--accent-crimson)' : '#fff',
              }}
            >
              Dashboard
            </Link>
            <Link
              to="/mood"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                ...styles.mobileNavLink,
                color: location.pathname.includes('/mood') ? 'var(--accent-crimson)' : '#fff',
              }}
            >
              Mood & Context
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                ...styles.mobileNavLink,
                color: location.pathname === '/about' ? 'var(--accent-crimson)' : '#fff',
              }}
            >
              About Us
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                ...styles.mobileNavLink,
                color: location.pathname === '/contact' ? 'var(--accent-crimson)' : '#fff',
              }}
            >
              Contact Us
            </Link>
            {isAuthenticated && (
              <Link
                to="/watchlist"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  ...styles.mobileNavLink,
                  color: location.pathname === '/watchlist' ? 'var(--accent-crimson)' : '#fff',
                }}
              >
                Watchlist
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const styles = {
  nav: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    height: 'var(--nav-height)',
    backgroundColor: 'rgba(10, 11, 14, 0.94)',
    backdropFilter: 'blur(16px)',
    borderBottom: '1px solid var(--border-subtle)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
  },
  navContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1.25rem',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    textDecoration: 'none',
    flexShrink: 0,
  },
  brandIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, var(--accent-crimson), #8a2be2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '1.15rem',
    letterSpacing: '-0.03em',
  },
  brandBadge: {
    fontSize: '0.58rem',
    fontWeight: 700,
    color: 'var(--accent-gold)',
    backgroundColor: 'rgba(245, 197, 24, 0.12)',
    padding: '2px 6px',
    borderRadius: '4px',
    marginLeft: '6px',
    border: '1px solid rgba(245, 197, 24, 0.25)',
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
  },
  navLink: {
    fontSize: '0.9rem',
    fontWeight: 600,
    padding: '0.4rem 0',
    transition: 'color var(--transition-fast)',
    textDecoration: 'none',
  },
  searchWrapper: {
    position: 'relative',
    flex: '1',
    maxWidth: '380px',
  },
  searchForm: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '0.52rem 2.2rem 0.52rem 2.4rem',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-full)',
    color: '#fff',
    fontSize: '0.88rem',
    outline: 'none',
    transition: 'all var(--transition-fast)',
  },
  clearBtn: {
    position: 'absolute',
    right: '10px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  dropdown: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: 0,
    right: 0,
    backgroundColor: '#13151f',
    border: '1px solid var(--border-hover)',
    borderRadius: '12px',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    zIndex: 1100,
    maxHeight: '440px',
    overflowY: 'auto',
  },
  resultsList: {
    padding: '0.5rem 0',
  },
  dropdownSectionLabel: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: 'var(--text-muted)',
    padding: '0.4rem 1rem',
    letterSpacing: '0.05em',
  },
  resultItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.55rem 1rem',
    cursor: 'pointer',
    transition: 'background var(--transition-fast)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
  },
  resultMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    overflow: 'hidden',
  },
  resultTitle: {
    fontSize: '0.88rem',
    fontWeight: 600,
    color: '#fff',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  resultSub: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  imdbPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    color: 'var(--accent-gold)',
    fontWeight: 700,
  },
  genreList: {
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  noResults: {
    padding: '1.25rem',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
  },
  suggestionPanel: {
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  suggestionSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  suggestionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
  },
  pillsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.4rem',
  },
  pill: {
    padding: '0.35rem 0.75rem',
    borderRadius: '16px',
    fontSize: '0.78rem',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)',
  },
  authActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexShrink: 0,
  },
  guestButtons: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  userMenu: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  userProfileLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    textDecoration: 'none',
  },
  avatar: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent-crimson)',
    color: '#fff',
    fontWeight: 700,
    fontSize: '0.88rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: '0.88rem',
    fontWeight: 600,
    color: '#fff',
  },
  logoutBtn: {
    color: 'var(--text-muted)',
    padding: '6px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color var(--transition-fast)',
  },
  mobileToggleBtn: {
    display: 'none',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '8px',
  },
  mobileDrawer: {
    position: 'absolute',
    top: 'var(--nav-height)',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10, 11, 14, 0.98)',
    backdropFilter: 'blur(16px)',
    borderBottom: '1px solid var(--border-subtle)',
    padding: '1.25rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    zIndex: 999,
  },
  mobileNavLink: {
    fontSize: '1rem',
    fontWeight: 600,
    textDecoration: 'none',
    padding: '0.5rem 0',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    transition: 'color var(--transition-fast)',
  },
};
