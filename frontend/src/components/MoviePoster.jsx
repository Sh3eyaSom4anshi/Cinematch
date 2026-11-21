import React, { useState, useEffect } from 'react';
import { Film } from 'lucide-react';

const PLACEHOLDER_PATH = '/images/movie-placeholder.svg';

export const MoviePoster = ({
  movie,
  posterUrl: propPosterUrl,
  title: propTitle,
  releaseYear: propReleaseYear,
  alt,
  className = '',
  style = {},
  aspectRatio = '2 / 3',
  objectFit = 'cover',
  showInfo = true,
  size = 'card', // 'card' | 'thumb' | 'details' | 'hero'
  priority = false,
}) => {
  // Extract fields from movie object or direct props
  const rawPosterUrl = propPosterUrl ?? movie?.poster_url ?? movie?.poster_path ?? null;
  const movieTitle = propTitle ?? movie?.title ?? movie?.original_title ?? 'Untitled Film';
  const movieYear =
    propReleaseYear ??
    movie?.release_year ??
    (movie?.release_date ? String(movie.release_date).substring(0, 4) : null);

  // Validate initial URL
  const isValidUrl =
    typeof rawPosterUrl === 'string' &&
    rawPosterUrl.trim().length > 0 &&
    rawPosterUrl.trim() !== 'null' &&
    rawPosterUrl.trim() !== 'undefined';

  const [hasError, setHasError] = useState(!isValidUrl);
  const [isLoaded, setIsLoaded] = useState(false);

  // If the movie or poster URL changes, re-evaluate
  useEffect(() => {
    if (!isValidUrl) {
      setHasError(true);
      setIsLoaded(false);
    } else {
      setHasError(false);
      setIsLoaded(false);
    }
  }, [rawPosterUrl, isValidUrl]);

  const handleImageError = (e) => {
    // 1. Prevent infinite error loop
    e.currentTarget.onerror = null;
    setHasError(true);
  };

  const handleImageLoad = () => {
    setIsLoaded(true);
  };

  // Dynamic sizing configurations
  const isThumb = size === 'thumb';
  const isDetails = size === 'details';

  return (
    <div
      className={`movie-poster-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio,
        backgroundColor: '#10121a',
        borderRadius: isThumb ? '4px' : isDetails ? '12px' : '8px',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        ...style,
      }}
    >
      {!hasError && isValidUrl ? (
        <img
          src={rawPosterUrl.trim()}
          alt={alt || movieTitle}
          onError={handleImageError}
          onLoad={handleImageLoad}
          loading={priority ? 'eager' : 'lazy'}
          style={{
            width: '100%',
            height: '100%',
            objectFit,
            display: 'block',
            opacity: isLoaded ? 1 : 0.4,
            transition: 'opacity 0.25s ease-out',
          }}
        />
      ) : (
        /* Custom CineMatch Branded Streaming Fallback */
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: isThumb ? '0.25rem' : isDetails ? '1.5rem 1rem' : '1rem 0.85rem',
            background: 'linear-gradient(145deg, #161824 0%, #0d0f16 60%, #07080c 100%)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          {/* Subtle Ambient Red Glow */}
          <div
            style={{
              position: 'absolute',
              top: '25%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '70%',
              height: '40%',
              background: 'radial-gradient(circle, rgba(229, 9, 20, 0.16) 0%, rgba(229, 9, 20, 0) 70%)',
              pointerEvents: 'none',
            }}
          />

          {/* Top Brand Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: isThumb ? '0.55rem' : '0.65rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: '#ffffff',
              opacity: 0.85,
              zIndex: 1,
            }}
          >
            <span style={{ color: '#fff' }}>CINE</span>
            <span style={{ color: 'var(--accent-crimson)' }}>MATCH</span>
          </div>

          {/* Center Cinematic Icon */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isThumb ? '2px' : '0.4rem',
              zIndex: 1,
              flex: 1,
            }}
          >
            <div
              style={{
                width: isThumb ? '24px' : isDetails ? '56px' : '44px',
                height: isThumb ? '24px' : isDetails ? '56px' : '44px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(229, 9, 20, 0.25), rgba(184, 5, 14, 0.1))',
                border: '1px solid rgba(229, 9, 20, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(229, 9, 20, 0.3)',
              }}
            >
              <Film
                size={isThumb ? 13 : isDetails ? 26 : 20}
                color="var(--accent-crimson)"
              />
            </div>
            {!isThumb && (
              <span
                style={{
                  fontSize: isDetails ? '0.72rem' : '0.64rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                No Poster Available
              </span>
            )}
          </div>

          {/* Bottom Title & Year Details */}
          {showInfo && !isThumb && (
            <div
              style={{
                width: '100%',
                zIndex: 1,
                paddingTop: '0.5rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <div
                title={movieTitle}
                style={{
                  fontSize: isDetails ? '1rem' : '0.85rem',
                  fontWeight: 700,
                  color: '#ffffff',
                  lineHeight: 1.25,
                  overflow: 'hidden',
                  display: '-webkit-box',
                  WebkitLineClamp: isDetails ? 3 : 2,
                  WebkitBoxOrient: 'vertical',
                  textShadow: '0 2px 6px rgba(0, 0, 0, 0.8)',
                }}
              >
                {movieTitle}
              </div>
              {movieYear && (
                <div
                  style={{
                    fontSize: isDetails ? '0.8rem' : '0.72rem',
                    color: 'var(--accent-gold)',
                    fontWeight: 600,
                    marginTop: '2px',
                  }}
                >
                  {movieYear}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
