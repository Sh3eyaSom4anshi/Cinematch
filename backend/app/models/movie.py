import json
from datetime import datetime, timezone
from app.extensions import db


def utc_now():
    return datetime.now(timezone.utc)


class Movie(db.Model):
    __tablename__ = "movies"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    imdb_id = db.Column(db.String(20), unique=True, nullable=True, index=True)
    movielens_id = db.Column(db.Integer, unique=True, nullable=True, index=True)
    tmdb_id = db.Column(db.Integer, nullable=True, index=True)
    title = db.Column(db.String(255), nullable=False, index=True)
    original_title = db.Column(db.String(255))
    release_year = db.Column(db.Integer, nullable=True, index=True)
    release_date = db.Column(db.String(20))
    runtime = db.Column(db.Integer, nullable=True)
    genres = db.Column(db.Text)  # JSON-encoded array of genre names
    imdb_rating = db.Column(db.Float, nullable=True, index=True)
    imdb_votes = db.Column(db.Integer, default=0, index=True)
    tmdb_popularity = db.Column(db.Float, default=0.0, index=True)
    overview = db.Column(db.Text)
    poster_path = db.Column(db.String(255))
    poster_url = db.Column(db.String(500))
    backdrop_url = db.Column(db.String(500))
    director = db.Column(db.String(255), index=True)
    cast = db.Column(db.Text)  # JSON-encoded list
    keywords = db.Column(db.Text)  # JSON-encoded list
    trailer_url = db.Column(db.String(500))
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)

    # Relationships
    interactions = db.relationship("Interaction", backref="movie", cascade="all, delete-orphan", lazy="dynamic")
    ratings = db.relationship("Rating", backref="movie", cascade="all, delete-orphan", lazy="dynamic")
    watchlist_items = db.relationship("Watchlist", backref="movie", cascade="all, delete-orphan", lazy="dynamic")
    watch_history_items = db.relationship("WatchHistory", backref="movie", cascade="all, delete-orphan", lazy="dynamic")

    def get_parsed_genres(self):
        if not self.genres:
            return []
        try:
            parsed = json.loads(self.genres)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        return [g.strip() for g in self.genres.split(",") if g.strip()]

    def get_parsed_cast(self):
        if not self.cast:
            return []
        try:
            parsed = json.loads(self.cast)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        return [c.strip() for c in self.cast.split(",") if c.strip()]

    def get_parsed_keywords(self):
        if not self.keywords:
            return []
        try:
            parsed = json.loads(self.keywords)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        return [k.strip() for k in self.keywords.split(",") if k.strip()]

    def to_dict(self):
        # Format friendly rating representation
        vote_avg = self.imdb_rating if self.imdb_rating is not None else 0.0
        return {
            "id": self.id,
            "imdb_id": self.imdb_id,
            "movielens_id": self.movielens_id,
            "tmdb_id": self.tmdb_id or self.id,
            "title": self.title,
            "original_title": self.original_title or self.title,
            "release_year": self.release_year,
            "release_date": self.release_date,
            "runtime": self.runtime,
            "overview": self.overview or "",
            "genres": self.get_parsed_genres(),
            "imdb_rating": round(float(self.imdb_rating), 1) if self.imdb_rating is not None else None,
            "imdb_votes": int(self.imdb_votes or 0),
            "vote_average": round(float(vote_avg), 1),
            "vote_count": int(self.imdb_votes or 0),
            "popularity": round(float(self.tmdb_popularity or 0.0), 2),
            "poster_path": self.poster_path,
            "poster_url": self.poster_url,
            "backdrop_url": self.backdrop_url,
            "cast": self.get_parsed_cast()[:15],
            "director": self.director,
            "keywords": self.get_parsed_keywords()[:20],
            "trailer_url": self.trailer_url,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
