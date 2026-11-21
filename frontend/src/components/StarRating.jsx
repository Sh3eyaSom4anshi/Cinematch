import React, { useState } from 'react';
import { Star } from 'lucide-react';

export const StarRating = ({
  currentRating = 0, // Either 1-5 star scale or 1-10 IMDb scale
  onRate,
  disabled = false,
  size = 20,
  showLabel = true,
}) => {
  const [hoverRating, setHoverRating] = useState(0);

  // Normalize currentRating to 1-5 star scale for star display
  const normalizedRating = currentRating > 5.0 ? currentRating / 2.0 : currentRating;
  const activeRating = hoverRating > 0 ? hoverRating : normalizedRating;

  const handleStarClick = (starVal) => {
    if (disabled || !onRate) return;
    // If clicking exact same rating, allow toggling or setting
    onRate(starVal);
  };

  return (
    <div style={styles.container}>
      <div style={styles.starsWrapper}>
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const isFull = activeRating >= starIndex;
          const isHalf = !isFull && activeRating >= starIndex - 0.5;

          return (
            <button
              key={starIndex}
              type="button"
              disabled={disabled}
              onClick={() => handleStarClick(starIndex)}
              onMouseEnter={() => !disabled && setHoverRating(starIndex)}
              onMouseLeave={() => !disabled && setHoverRating(0)}
              style={styles.starBtn}
              aria-label={`Rate ${starIndex} out of 5 stars`}
            >
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <Star
                  size={size}
                  color={isFull || isHalf ? 'var(--accent-gold)' : '#3f4457'}
                  fill={isFull ? 'var(--accent-gold)' : 'none'}
                  style={{ transition: 'transform 0.15s ease' }}
                />
                {isHalf && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '50%',
                      overflow: 'hidden',
                    }}
                  >
                    <Star size={size} color="var(--accent-gold)" fill="var(--accent-gold)" />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {showLabel && (
        <div style={styles.labelWrapper}>
          {activeRating > 0 ? (
            <div style={styles.scoreText}>
              <span style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>
                {activeRating.toFixed(1)} ★
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginLeft: 4 }}>
                ({(activeRating * 2).toFixed(1)}/10)
              </span>
            </div>
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Rate movie</span>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  starsWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
  },
  starBtn: {
    background: 'transparent',
    border: 'none',
    padding: '2px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1,
  },
  labelWrapper: {
    minWidth: '70px',
  },
  scoreText: {
    display: 'flex',
    alignItems: 'baseline',
    fontSize: '0.9rem',
  },
};
