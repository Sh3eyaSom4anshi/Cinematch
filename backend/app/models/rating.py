from datetime import datetime, timezone
from app.extensions import db


class Rating(db.Model):
    __tablename__ = "ratings"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    movie_id = db.Column(db.Integer, db.ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True)
    rating = db.Column(db.Float, nullable=False)  # Normalized 0.5 to 5.0 stars or 1.0 to 10.0
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.UniqueConstraint("user_id", "movie_id", name="uq_user_movie_rating"),
    )

    def to_dict(self):
        val = float(self.rating)
        # Support both 1-5 star UI representation and 1-10 IMDb style
        star_val = val if val <= 5.0 else round(val / 2.0, 1)
        ten_val = val if val > 5.0 else round(val * 2.0, 1)

        return {
            "id": self.id,
            "user_id": self.user_id,
            "movie_id": self.movie_id,
            "tmdb_id": self.movie.tmdb_id if self.movie else None,
            "imdb_id": self.movie.imdb_id if self.movie else None,
            "movielens_id": self.movie.movielens_id if self.movie else None,
            "movie_title": self.movie.title if self.movie else None,
            "rating": round(val, 1),
            "star_rating": round(star_val, 1),
            "rating_10": round(ten_val, 1),
            "movie": self.movie.to_dict() if self.movie else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
