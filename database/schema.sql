-- =============================================================================
-- CineMatch: Netflix × IMDb × MovieLens Hybrid Movie Recommendation System
-- Database Schema for MySQL
-- Database: movie_recommendation_db
-- =============================================================================

CREATE DATABASE IF NOT EXISTS movie_recommendation_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE movie_recommendation_db;

-- -----------------------------------------------------------------------------
-- 1. Users Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. Movies Table (Unified IMDb, MovieLens, TMDB)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    imdb_id VARCHAR(20) UNIQUE DEFAULT NULL,         -- IMDb tconst (e.g. tt0111161)
    movielens_id INT UNIQUE DEFAULT NULL,            -- MovieLens movieId (e.g. 1)
    tmdb_id INT DEFAULT NULL,                        -- TMDB ID
    title VARCHAR(255) NOT NULL,
    original_title VARCHAR(255) DEFAULT NULL,
    release_year INT DEFAULT NULL,
    release_date VARCHAR(20) DEFAULT NULL,
    runtime INT DEFAULT NULL,                        -- Duration in minutes
    genres TEXT DEFAULT NULL,                        -- JSON array of genre strings
    imdb_rating DECIMAL(3, 1) DEFAULT NULL,          -- Official IMDb score (1.0 - 10.0)
    imdb_votes INT DEFAULT 0,                        -- Verified IMDb vote count
    tmdb_popularity DECIMAL(10, 4) DEFAULT 0.0,
    overview TEXT DEFAULT NULL,
    poster_path VARCHAR(255) DEFAULT NULL,
    poster_url VARCHAR(500) DEFAULT NULL,
    backdrop_url VARCHAR(500) DEFAULT NULL,
    director VARCHAR(255) DEFAULT NULL,
    `cast` TEXT DEFAULT NULL,                        -- JSON array of cast members
    keywords TEXT DEFAULT NULL,                      -- JSON array of keywords / tags
    trailer_url VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_movie_imdb (imdb_id),
    INDEX idx_movie_movielens (movielens_id),
    INDEX idx_movie_tmdb (tmdb_id),
    INDEX idx_movie_title (title),
    INDEX idx_movie_year (release_year),
    INDEX idx_movie_director (director),
    INDEX idx_movie_imdb_rating (imdb_rating DESC),
    INDEX idx_movie_imdb_votes (imdb_votes DESC),
    INDEX idx_movie_popularity (tmdb_popularity DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. Normalized Genres Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS genres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    INDEX idx_genre_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. Movie Genres Association Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movie_genres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    movie_id INT NOT NULL,
    genre_id INT NOT NULL,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE,
    UNIQUE KEY uq_movie_genre (movie_id, genre_id),
    INDEX idx_mg_movie (movie_id),
    INDEX idx_mg_genre (genre_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. User Ratings Table (0.5 to 5.0 Stars with half-star increments)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    rating DECIMAL(2, 1) NOT NULL,                   -- 0.5 to 5.0 stars
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_movie_rating (user_id, movie_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    INDEX idx_rating_user (user_id),
    INDEX idx_rating_movie (movie_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. Watch History Table (Movies marked as watched)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS watch_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    watched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    INDEX idx_history_user (user_id),
    INDEX idx_history_movie (movie_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. Watchlist Table (Saved Movies)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS watchlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_movie_watchlist (user_id, movie_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    INDEX idx_watchlist_user (user_id),
    INDEX idx_watchlist_movie (movie_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. User Preferences Table (Cold-Start onboarding & personalized profiles)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_preferences (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    favorite_genres TEXT DEFAULT NULL,               -- JSON list of preferred genres
    onboarded BOOLEAN DEFAULT FALSE,
    preferred_mood VARCHAR(50) DEFAULT NULL,
    preferred_context VARCHAR(50) DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_pref_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 9. User Interactions Table (Binary Relation: U × M × Actions)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_interactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    action ENUM('like', 'dislike', 'skip', 'watched') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
    INDEX idx_interaction_user (user_id),
    INDEX idx_interaction_movie (movie_id),
    INDEX idx_interaction_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 10. Search History Table (Recent searches for registered users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS search_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    query VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_search_user (user_id),
    INDEX idx_search_query (query)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
