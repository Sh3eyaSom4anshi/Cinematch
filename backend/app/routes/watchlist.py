from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.watchlist import Watchlist
from app.models.movie import Movie
from app.routes.interactions import get_or_create_movie

watchlist_bp = Blueprint("watchlist", __name__, url_prefix="/api/watchlist")


@watchlist_bp.route("", methods=["GET"])
@jwt_required()
def get_watchlist():
    user_id = int(get_jwt_identity())
    items = (
        Watchlist.query.filter_by(user_id=user_id)
        .order_by(Watchlist.created_at.desc())
        .all()
    )
    results = [item.to_dict() for item in items]
    return jsonify({
        "total": len(results),
        "watchlist": results
    }), 200


@watchlist_bp.route("", methods=["POST"])
@jwt_required()
def add_to_watchlist():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    tmdb_id = data.get("tmdb_id")

    if not tmdb_id:
        return jsonify({"error": "tmdb_id is required."}), 400

    movie = get_or_create_movie(int(tmdb_id))
    if not movie:
        return jsonify({"error": f"Movie with TMDB ID {tmdb_id} not found."}), 404

    existing = Watchlist.query.filter_by(user_id=user_id, movie_id=movie.id).first()
    if existing:
        return jsonify({
            "message": "Movie is already in your watchlist.",
            "watchlist_item": existing.to_dict()
        }), 200

    item = Watchlist(user_id=user_id, movie_id=movie.id)
    db.session.add(item)
    db.session.commit()

    return jsonify({
        "message": "Movie added to watchlist.",
        "watchlist_item": item.to_dict()
    }), 201


@watchlist_bp.route("/<int:tmdb_id>", methods=["DELETE"])
@jwt_required()
def remove_from_watchlist(tmdb_id: int):
    user_id = int(get_jwt_identity())
    movie = Movie.query.filter_by(tmdb_id=tmdb_id).first()
    if not movie:
        return jsonify({"error": "Movie not found in database."}), 404

    item = Watchlist.query.filter_by(user_id=user_id, movie_id=movie.id).first()
    if not item:
        return jsonify({"error": "Movie is not in your watchlist."}), 404

    db.session.delete(item)
    db.session.commit()

    return jsonify({"message": "Movie removed from watchlist."}), 200
