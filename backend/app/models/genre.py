from app.extensions import db


class Genre(db.Model):
    __tablename__ = "genres"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(80), unique=True, nullable=False, index=True)

    def to_dict(self):
        return {"id": self.id, "name": self.name}


class MovieGenre(db.Model):
    __tablename__ = "movie_genres"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    movie_id = db.Column(db.Integer, db.ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True)
    genre_id = db.Column(db.Integer, db.ForeignKey("genres.id", ondelete="CASCADE"), nullable=False, index=True)

    __table_args__ = (
        db.UniqueConstraint("movie_id", "genre_id", name="uq_movie_genre"),
    )
