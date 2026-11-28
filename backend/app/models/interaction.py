from datetime import datetime, timezone
from app.extensions import db


class Interaction(db.Model):
    __tablename__ = "user_interactions"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    movie_id = db.Column(db.Integer, db.ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True)
    action = db.Column(db.Enum("like", "dislike", "skip", "watched", name="action_types"), nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "movie_id": self.movie_id,
            "tmdb_id": self.movie.tmdb_id if self.movie else None,
            "imdb_id": self.movie.imdb_id if self.movie else None,
            "movielens_id": self.movie.movielens_id if self.movie else None,
            "movie_title": self.movie.title if self.movie else None,
            "action": self.action,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
