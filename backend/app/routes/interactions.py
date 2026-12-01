import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.interaction import Interaction
from app.models.watch_history import WatchHistory
from app.models.movie import Movie
from app.services.recommendation_service import RecommendationService
from ml.recommendation_engine import get_engine

interactions_bp = Blueprint("interactions", __name__, url_prefix="/api/interactions")

ALLOWED_ACTIONS = {"like", "dislike", "skip", "watched"}


def get_or_create_movie(tmdb_id: int):
    """Ensure movie exists in the relational database using valid Movie model fields."""
    movie = Movie.query.filter_by(tmdb_id=tmdb_id).first()
    if movie:
        return movie

    # Try resolving via engine
    engine = get_engine()
    m_dict = engine.get_movie_by_id(tmdb_id)
    if not m_dict:
        return None

    # Check if already present by imdb_id or movielens_id to respect unique constraints
    imdb_id = m_dict.get("imdb_id")
    movielens_id = m_dict.get("movielens_id")
    if imdb_id:
        existing = Movie.query.filter_by(imdb_id=imdb_id).first()
        if existing:
            return existing
    if movielens_id is not None:
        existing = Movie.query.filter_by(movielens_id=movielens_id).first()
        if existing:
            return existing

    movie = Movie(
        imdb_id=imdb_id,
        movielens_id=movielens_id,
        tmdb_id=m_dict.get("tmdb_id") or tmdb_id,
        title=m_dict["title"],
        original_title=m_dict.get("original_title"),
        release_year=m_dict.get("release_year"),
        release_date=m_dict.get("release_date"),
        runtime=m_dict.get("runtime"),
        genres=json.dumps(m_dict.get("genres", [])),
        imdb_rating=m_dict.get("imdb_rating"),
        imdb_votes=m_dict.get("imdb_votes", 0),
        tmdb_popularity=m_dict.get("popularity", 0.0),
        overview=m_dict.get("overview", ""),
        poster_path=m_dict.get("poster_path"),
        poster_url=m_dict.get("poster_url"),
        backdrop_url=m_dict.get("backdrop_url"),
        director=m_dict.get("director"),
        cast=json.dumps(m_dict.get("cast", [])),
        keywords=json.dumps(m_dict.get("keywords", [])),
        trailer_url=m_dict.get("trailer_url"),
    )
    db.session.add(movie)
    db.session.commit()
    return movie


@interactions_bp.route("", methods=["POST"])
@jwt_required()
def add_interaction():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    tmdb_id = data.get("tmdb_id")
    action = str(data.get("action", "")).strip().lower()

    if not tmdb_id:
        return jsonify({"error": "tmdb_id is required."}), 400

    if action not in ALLOWED_ACTIONS:
        return jsonify({"error": f"Invalid action. Allowed: {list(ALLOWED_ACTIONS)}"}), 400

    movie = get_or_create_movie(int(tmdb_id))
    if not movie:
        return jsonify({"error": f"Movie with ID {tmdb_id} not found."}), 404

    # Record or update interaction
    interaction = Interaction.query.filter_by(user_id=user_id, movie_id=movie.id).first()
    if interaction:
        interaction.action = action
    else:
        interaction = Interaction(
            user_id=user_id,
            movie_id=movie.id,
            action=action
        )
        db.session.add(interaction)

    # If watched, record to WatchHistory
    if action == "watched":
        wh = WatchHistory(user_id=user_id, movie_id=movie.id)
        db.session.add(wh)

    db.session.commit()

    return jsonify({
        "message": "Interaction saved successfully.",
        "interaction": interaction.to_dict()
    }), 201


@interactions_bp.route("/history", methods=["GET"])
@jwt_required()
def get_history():
    user_id = int(get_jwt_identity())
    interactions = (
        Interaction.query.filter_by(user_id=user_id)
        .order_by(Interaction.created_at.desc())
        .limit(100)
        .all()
    )
    return jsonify({
        "total": len(interactions),
        "history": [i.to_dict() for i in interactions]
    }), 200


@interactions_bp.route("/watch-history", methods=["GET"])
@jwt_required()
def get_watch_history():
    user_id = int(get_jwt_identity())
    watches = (
        WatchHistory.query.filter_by(user_id=user_id)
        .order_by(WatchHistory.watched_at.desc())
        .limit(100)
        .all()
    )
    return jsonify({
        "total": len(watches),
        "watch_history": [w.to_dict() for w in watches]
    }), 200


@interactions_bp.route("/preferences", methods=["GET"])
@jwt_required()
def get_preferences():
    user_id = int(get_jwt_identity())
    profile = RecommendationService.get_user_genre_profile(user_id)
    return jsonify({
        "user_id": user_id,
        "genre_scores": profile
    }), 200
