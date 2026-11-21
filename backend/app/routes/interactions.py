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
    """Ensure movie exists in the relational database."""
    movie = Movie.query.filter_by(tmdb_id=tmdb_id).first()
    if movie:
        return movie

    # Try resolving via engine
    engine = get_engine()
    m_dict = engine.get_movie_by_id(tmdb_id)
    if not m_dict:
        return None

    movie = Movie(
        tmdb_id=m_dict["tmdb_id"],
        title=m_dict["title"],
        original_title=m_dict.get("original_title"),
        overview=m_dict.get("overview", ""),
        genres=json.dumps(m_dict.get("genres", [])),
        original_language=m_dict.get("original_language"),
        original_language_name=m_dict.get("original_language_name"),
        release_date=m_dict.get("release_date"),
        vote_average=m_dict.get("vote_average", 0.0),
        vote_count=m_dict.get("vote_count", 0),
        popularity=m_dict.get("popularity", 0.0),
        poster_path=m_dict.get("poster_path"),
        poster_url=m_dict.get("poster_url"),
        cast=json.dumps(m_dict.get("cast", [])),
        director=m_dict.get("director"),
        keywords=json.dumps(m_dict.get("keywords", [])),
        runtime=m_dict.get("runtime"),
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
