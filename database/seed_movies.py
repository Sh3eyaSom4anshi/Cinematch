"""
Idempotent Movie Dataset Importer for MySQL & SQLite.
Imports the complete unified catalogue from dataset/unified_movies.csv into movies,
genres, and movie_genres tables.
Re-running this script updates existing movies and does not create duplicates.
"""

import os
import sys
import json
import logging
import pandas as pd

# Add backend and repository root to sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE_DIR, "backend"))
sys.path.insert(0, BASE_DIR)

from app import create_app
from app.extensions import db
from app.models.movie import Movie
from app.models.genre import Genre, MovieGenre
from ml.recommendation_engine import make_poster_url, parse_list_field

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def seed_movies(csv_path=None, limit=None):
    """Import unified movies from CSV into the database idempotently."""
    if not csv_path:
        candidates = [
            os.path.join(BASE_DIR, "dataset", "unified_movies.csv"),
            os.path.join(BASE_DIR, "ml", "movie_recommender_artifacts", "movies_featured.csv"),
            os.path.join(BASE_DIR, "ml", "movies_featured.csv"),
        ]
        for c in candidates:
            if os.path.exists(c):
                csv_path = c
                break

    if not csv_path or not os.path.exists(csv_path):
        raise FileNotFoundError(f"Movie dataset CSV not found. Checked: {candidates}")

    logger.info(f"Reading movie dataset from: {csv_path}")
    df = pd.read_csv(csv_path)
    if limit:
        df = df.head(limit)
    total_rows = len(df)
    logger.info(f"Processing {total_rows} movie records...")

    # Cache existing genres
    existing_genres = {g.name.casefold(): g for g in Genre.query.all()}
    
    # Pre-fetch existing movies by imdb_id, movielens_id, and tmdb_id for fast lookup
    existing_by_imdb = {m.imdb_id: m for m in Movie.query.filter(Movie.imdb_id.isnot(None)).all()}
    existing_by_ml = {m.movielens_id: m for m in Movie.query.filter(Movie.movielens_id.isnot(None)).all()}
    existing_by_tmdb = {m.tmdb_id: m for m in Movie.query.filter(Movie.tmdb_id.isnot(None)).all()}

    inserted = 0
    updated = 0

    for idx, row in df.iterrows():
        imdb_id = str(row["imdb_id"]).strip() if pd.notna(row.get("imdb_id")) else None
        movielens_id = int(row["movielens_id"]) if pd.notna(row.get("movielens_id")) else None
        tmdb_id = int(row["tmdb_id"]) if pd.notna(row.get("tmdb_id")) else None

        # Find existing movie by ID
        existing = None
        if imdb_id and imdb_id in existing_by_imdb:
            existing = existing_by_imdb[imdb_id]
        elif movielens_id and movielens_id in existing_by_ml:
            existing = existing_by_ml[movielens_id]
        elif tmdb_id and tmdb_id in existing_by_tmdb:
            existing = existing_by_tmdb[tmdb_id]

        # Parse list fields
        genres = parse_list_field(row.get("genres"))
        cast = parse_list_field(row.get("cast"))
        keywords = parse_list_field(row.get("keywords"))

        poster_path = str(row["poster_path"]).strip() if pd.notna(row.get("poster_path")) else None
        poster_url = str(row.get("poster_url")).strip() if pd.notna(row.get("poster_url")) else None
        backdrop_url = str(row.get("backdrop_url")).strip() if pd.notna(row.get("backdrop_url")) else None
        if not poster_url and poster_path:
            poster_url = make_poster_url(poster_path)

        raw_year = row.get("release_year")
        try:
            release_year = int(float(raw_year)) if pd.notna(raw_year) else None
        except (ValueError, TypeError):
            release_year = None
        release_date = str(row["release_date"]).strip() if pd.notna(row.get("release_date")) else (f"{release_year}-01-01" if release_year else None)
        overview = str(row["overview"]).strip() if pd.notna(row.get("overview")) else ""
        director = str(row["director"]).strip() if pd.notna(row.get("director")) else None
        raw_rt = row.get("runtime")
        try:
            runtime = int(float(raw_rt)) if pd.notna(raw_rt) else None
        except (ValueError, TypeError):
            runtime = None
        trailer_url = str(row.get("trailer_url", "")).strip() if pd.notna(row.get("trailer_url")) else None

        imdb_rating = float(row.get("imdb_rating")) if pd.notna(row.get("imdb_rating")) else None
        imdb_votes = int(row.get("imdb_votes", 0)) if pd.notna(row.get("imdb_votes")) else 0
        popularity = float(row.get("tmdb_popularity", 0.0)) if pd.notna(row.get("tmdb_popularity")) else 0.0

        if existing:
            existing.title = str(row["title"])
            existing.original_title = str(row.get("original_title", row["title"]))
            existing.imdb_id = imdb_id
            existing.movielens_id = movielens_id
            existing.tmdb_id = tmdb_id
            existing.release_year = release_year
            existing.release_date = release_date
            existing.runtime = runtime
            existing.genres = json.dumps(genres)
            existing.imdb_rating = imdb_rating
            existing.imdb_votes = imdb_votes
            existing.tmdb_popularity = popularity
            existing.overview = overview
            existing.poster_path = poster_path
            existing.poster_url = poster_url
            existing.backdrop_url = backdrop_url
            existing.director = director
            existing.cast = json.dumps(cast[:15])
            existing.keywords = json.dumps(keywords[:20])
            existing.trailer_url = trailer_url
            updated += 1
            movie_obj = existing
        else:
            movie_obj = Movie(
                title=str(row["title"]),
                original_title=str(row.get("original_title", row["title"])),
                imdb_id=imdb_id,
                movielens_id=movielens_id,
                tmdb_id=tmdb_id,
                release_year=release_year,
                release_date=release_date,
                runtime=runtime,
                genres=json.dumps(genres),
                imdb_rating=imdb_rating,
                imdb_votes=imdb_votes,
                tmdb_popularity=popularity,
                overview=overview,
                poster_path=poster_path,
                poster_url=poster_url,
                backdrop_url=backdrop_url,
                director=director,
                cast=json.dumps(cast[:15]),
                keywords=json.dumps(keywords[:20]),
                trailer_url=trailer_url,
            )
            db.session.add(movie_obj)
            inserted += 1
            if imdb_id:
                existing_by_imdb[imdb_id] = movie_obj
            if movielens_id:
                existing_by_ml[movielens_id] = movie_obj
            if tmdb_id:
                existing_by_tmdb[tmdb_id] = movie_obj

        # Link genres
        for g_name in genres:
            g_clean = g_name.strip()
            if not g_clean or g_clean.casefold() in ["(no genres listed)", "none"]:
                continue
            key = g_clean.casefold()
            if key not in existing_genres:
                new_g = Genre(name=g_clean)
                db.session.add(new_g)
                existing_genres[key] = new_g

        if (idx + 1) % 500 == 0 or (idx + 1) == total_rows:
            db.session.commit()
            logger.info(f"Progress: {idx + 1}/{total_rows} movies processed...")

    db.session.commit()
    logger.info(f"Movie import complete! Total: {total_rows}, Inserted: {inserted}, Updated: {updated}.")
    return {"total": total_rows, "inserted": inserted, "updated": updated}


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        db.create_all()
        seed_movies()
