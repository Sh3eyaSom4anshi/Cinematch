import json
from datetime import datetime, timezone
from app.extensions import db


class UserPreference(db.Model):
    __tablename__ = "user_preferences"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    favorite_genres = db.Column(db.Text, default="[]")  # JSON array
    onboarded = db.Column(db.Boolean, default=False)
    preferred_mood = db.Column(db.String(50), nullable=True)
    preferred_context = db.Column(db.String(50), nullable=True)
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    def get_favorite_genres(self):
        if not self.favorite_genres:
            return []
        try:
            parsed = json.loads(self.favorite_genres)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        return []

    def set_favorite_genres(self, genres_list):
        if isinstance(genres_list, list):
            self.favorite_genres = json.dumps([str(g).strip() for g in genres_list if str(g).strip()])
        else:
            self.favorite_genres = "[]"

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "favorite_genres": self.get_favorite_genres(),
            "onboarded": bool(self.onboarded),
            "preferred_mood": self.preferred_mood,
            "preferred_context": self.preferred_context,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
