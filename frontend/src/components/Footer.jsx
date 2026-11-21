import React from 'react';
import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';

export const Footer = () => {
  return (
    <footer style={styles.footer}>
      <div className="container" style={styles.container}>
        <div style={styles.topRow}>
          {/* Logo & Short Description */}
          <div style={styles.brandSection}>
            <Link to="/" style={styles.brand}>
              <div style={styles.brandIcon}>
                <Film size={20} color="#fff" />
              </div>
              <div style={styles.brandText}>
                <span style={{ color: '#fff', fontWeight: 800 }}>CINE</span>
                <span style={{ color: 'var(--accent-crimson)', fontWeight: 800 }}>MATCH</span>
              </div>
            </Link>
            <p style={styles.tagline}>Discover movies you'll love.</p>
          </div>

          {/* Clean Navigation Links */}
          <nav style={styles.navLinks} aria-label="Footer Navigation">
            <Link to="/" style={styles.link}>
              Home
            </Link>
            <Link to="/about" style={styles.link}>
              About Us
            </Link>
            <Link to="/contact" style={styles.link}>
              Contact Us
            </Link>
            <a href="#privacy" onClick={(e) => { e.preventDefault(); alert('Privacy Policy: CineMatch respects your privacy. Your rating history and preferences are stored securely to tailor your personal movie recommendations.'); }} style={styles.link}>
              Privacy Policy
            </a>
          </nav>
        </div>

        {/* Bottom Copyright */}
        <div style={styles.bottom}>
          <div>
            © {new Date().getFullYear()} CineMatch. All rights reserved.
          </div>
          <div style={styles.copyrightSub}>
            Streaming cinema discovery and personalized recommendations.
          </div>
        </div>
      </div>
    </footer>
  );
};

const styles = {
  footer: {
    backgroundColor: '#07080b',
    borderTop: '1px solid var(--border-subtle)',
    padding: '2.5rem 0 2rem',
    marginTop: '4rem',
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.75rem',
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1.5rem',
  },
  brandSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    textDecoration: 'none',
  },
  brandIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg, var(--accent-crimson), #8a2be2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    fontSize: '1.15rem',
    letterSpacing: '-0.02em',
  },
  tagline: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    margin: 0,
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.75rem',
    flexWrap: 'wrap',
  },
  link: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    transition: 'color var(--transition-fast)',
    cursor: 'pointer',
  },
  bottom: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '1.25rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  copyrightSub: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
};
