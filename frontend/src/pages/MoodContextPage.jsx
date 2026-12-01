import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Smile,
  Heart,
  Zap,
  Droplets,
  Lightbulb,
  Laugh,
  Ghost,
  Trophy,
  User,
  Users,
  Sun,
  Timer,
  Moon,
  Wine,
  Sparkles,
  Info,
} from 'lucide-react';
import { recommendationsApi } from '../api/recommendations';
import { MovieCard } from '../components/MovieCard';
import { MovieCardSkeleton } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';

const MOODS = [
  { id: 'happy', label: 'Feel-Good & Joyful', icon: Smile, color: '#fbc531', desc: 'Uplifting comedy, animation & warmth' },
  { id: 'romantic', label: 'Romantic & Intimate', icon: Heart, color: '#e84118', desc: 'Passionate romance & heartfelt connection' },
  { id: 'thrilling', label: 'Adrenaline & Thrills', icon: Zap, color: '#e50914', desc: 'High-octane action, suspense & crime' },
  { id: 'emotional', label: 'Melancholy & Moving', icon: Droplets, color: '#00a8ff', desc: 'Deep drama & emotionally rich stories' },
  { id: 'thought-provoking', label: 'Cerebral & Mind-Bending', icon: Lightbulb, color: '#9c88ff', desc: 'Intricate sci-fi, philosophical & mysteries' },
  { id: 'funny', label: 'Hilarious Comedy', icon: Laugh, color: '#4cd137', desc: 'Pure laughs, satire & witty humor' },
  { id: 'spooky', label: 'Spooky & Suspenseful', icon: Ghost, color: '#ff7979', desc: 'Chilling horror, supernatural & dark tales' },
  { id: 'inspired', label: 'Inspiring & Triumphant', icon: Trophy, color: '#f39c12', desc: 'Biographies, historical grit & underdog victories' },
];

const CONTEXTS = [
  { id: 'solo', label: 'Solo Cinema', icon: User, desc: 'Immersive storytelling for uninterrupted focus' },
  { id: 'date-night', label: 'Date Night', icon: Wine, desc: 'Engaging, charming & conversation-starting' },
  { id: 'family', label: 'Family Night', icon: Users, desc: 'Wholesome entertainment suitable for all generations' },
  { id: 'friends', label: 'Friends Hangout', icon: Sun, desc: 'Crowd-pleasers with high energy & entertainment value' },
  { id: 'weekend', label: 'Weekend Binge', icon: Sparkles, desc: 'Epic cinematic journeys & expansive universes' },
  { id: 'late-night', label: 'Late-Night Chill', icon: Moon, desc: 'Atmospheric aesthetics & late-hour immersion' },
];

export const MoodContextPage = () => {
  const [selectedMood, setSelectedMood] = useState('thrilling');
  const [selectedContext, setSelectedContext] = useState('weekend');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasQueried, setHasQueried] = useState(false);
  const { showToast } = useToast();

  const handleGenerate = async (mood = selectedMood, context = selectedContext) => {
    setLoading(true);
    setHasQueried(true);
    try {
      const res = await recommendationsApi.getMoodRecommendations(mood, context, 16);
      const list = Array.isArray(res?.results) ? res.results : [];
      setResults(list);
      showToast(`Curated ${list.length} movies for ${mood} mood & ${context} context!`, 'success');
    } catch (err) {
      console.error('Error getting mood recommendations:', err);
      showToast('Failed to fetch recommendations', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem 5rem' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        style={styles.header}
      >
        <div style={styles.badgeWrapper}>
          <Compass size={16} color="var(--accent-gold)" />
          <span style={styles.headerBadge}>DYNAMIC MOOD & SITUATION ENGINE</span>
        </div>
        <h1 style={styles.title}>What Movie Experience Fits Your State of Mind?</h1>
        <p style={styles.subtitle}>
          Select your current emotional mindset and viewing setting. Our hybrid recommendation engine
          applies multi-objective scoring combining mood alignment (0.15) and context weighting (0.10).
        </p>
      </motion.div>

      {/* Selectors Section */}
      <div style={styles.selectorCard}>
        {/* Step 1: Mood (8 moods) */}
        <div style={styles.stepSection}>
          <div style={styles.stepTitle}>
            <span style={styles.stepNumber}>1</span>
            <span>Choose Your Mood</span>
          </div>
          <div style={styles.optionsGrid}>
            {MOODS.map((m) => {
              const Icon = m.icon;
              const isSelected = selectedMood === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMood(m.id)}
                  style={{
                    ...styles.optionCard,
                    borderColor: isSelected ? m.color : 'var(--border-subtle)',
                    backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.08)' : 'var(--bg-card)',
                    boxShadow: isSelected ? `0 0 16px ${m.color}33` : 'none',
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div style={{ ...styles.iconCircle, backgroundColor: `${m.color}22` }}>
                    <Icon size={22} color={m.color} />
                  </div>
                  <div style={styles.optionLabel}>{m.label}</div>
                  <div style={styles.optionDesc}>{m.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Context (6 contexts) */}
        <div style={styles.stepSection}>
          <div style={styles.stepTitle}>
            <span style={styles.stepNumber}>2</span>
            <span>Choose Your Viewing Setting</span>
          </div>
          <div style={styles.optionsGrid}>
            {CONTEXTS.map((c) => {
              const Icon = c.icon;
              const isSelected = selectedContext === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedContext(c.id)}
                  style={{
                    ...styles.optionCard,
                    borderColor: isSelected ? 'var(--accent-crimson)' : 'var(--border-subtle)',
                    backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.08)' : 'var(--bg-card)',
                    boxShadow: isSelected ? '0 0 16px rgba(229, 9, 20, 0.25)' : 'none',
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div style={styles.iconCircle}>
                    <Icon size={20} color={isSelected ? 'var(--accent-crimson)' : 'var(--text-secondary)'} />
                  </div>
                  <div style={styles.optionLabel}>{c.label}</div>
                  <div style={styles.optionDesc}>{c.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div style={styles.ctaWrap}>
          <button
            onClick={() => handleGenerate()}
            disabled={loading}
            className="btn btn-primary"
            style={{ padding: '0.85rem 2.5rem', fontSize: '1rem', minWidth: '240px' }}
          >
            <Sparkles size={18} />
            {loading ? 'Calculating Mathematical Match...' : 'Generate Recommendations'}
          </button>
        </div>
      </div>

      {/* Results Presentation */}
      {hasQueried && (
        <div style={styles.resultsSection}>
          <div style={styles.resultsHeader}>
            <div>
              <h2 style={styles.resultsTitle}>
                Curated Recommendations: {selectedMood.toUpperCase()} × {selectedContext.toUpperCase()}
              </h2>
              <p style={styles.resultsSubtitle}>
                Filtered and weighted in real-time across 10,289 titles
              </p>
            </div>
            <span className="badge badge-netflix">{results.length} Matches</span>
          </div>

          {loading ? (
            <div style={styles.resultsGrid}>
              {Array.from({ length: 8 }).map((_, i) => (
                <MovieCardSkeleton key={i} />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div style={styles.resultsGrid}>
              {results.map((movie) => (
                <div key={movie.tmdb_id || movie.id} style={styles.cardWrapper}>
                  <MovieCard movie={movie} matchScore={movie.final_score} />
                  {movie.explanation && (
                    <div style={styles.explanationBox}>
                      <Info size={12} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{movie.explanation}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={styles.emptyState}>
              <h3>No direct matches found for this specific combination</h3>
              <p>Try broadening your mood or selecting a different viewing context.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  header: {
    textAlign: 'center',
    maxWidth: '740px',
    margin: '0 auto 2.5rem auto',
  },
  badgeWrapper: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: 'rgba(245, 197, 24, 0.1)',
    border: '1px solid rgba(245, 197, 24, 0.25)',
    padding: '0.3rem 0.8rem',
    borderRadius: '20px',
    marginBottom: '0.75rem',
  },
  headerBadge: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: 'var(--accent-gold)',
    letterSpacing: '0.04em',
  },
  title: {
    fontSize: '2.2rem',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.03em',
    marginBottom: '0.6rem',
  },
  subtitle: {
    fontSize: '0.98rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  selectorCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '16px',
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
    boxShadow: 'var(--shadow-md)',
  },
  stepSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  stepTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#fff',
  },
  stepNumber: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent-crimson)',
    color: '#fff',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
  },
  optionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.85rem',
  },
  optionCard: {
    padding: '1.1rem',
    borderRadius: '12px',
    border: '1px solid',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    transition: 'all 0.18s ease',
  },
  iconCircle: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  optionLabel: {
    fontSize: '0.95rem',
    fontWeight: 700,
    color: '#fff',
    marginTop: '0.2rem',
  },
  optionDesc: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    lineHeight: 1.35,
  },
  ctaWrap: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: '0.5rem',
  },
  resultsSection: {
    marginTop: '3.5rem',
  },
  resultsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: '1.5rem',
  },
  resultsTitle: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#fff',
  },
  resultsSubtitle: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  resultsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
    gap: '1.25rem',
  },
  cardWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  explanationBox: {
    fontSize: '0.72rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    padding: '0.4rem 0.6rem',
    display: 'flex',
    gap: '0.4rem',
    lineHeight: 1.35,
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-muted)',
  },
};
