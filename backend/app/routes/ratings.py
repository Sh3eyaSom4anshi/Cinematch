from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.rating import Rating
from app.models.movie import Movie
from app.routes.interactions import get_or_create_movie

ratings_bp = Blueprint("ratings", __name__, url_prefix="/api/ratings")


@ratings_bp.route("", methods=["POST"])
@jwt_required()
def add_or_update_rating():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    tmdb_id = data.get("tmdb_id")
    rating_val = data.get("rating")

    if not tmdb_id:
        return jsonify({"error": "tmdb_id is required."}), 400

    try:
        rating_num = float(rating_val)
        if rating_num < 0.5 or rating_num > 10.0:
            return jsonify({"error": "Rating must be between 0.5 and 10.0."}), 400
    except (ValueError, TypeError):
        return jsonify({"error": "A valid numerical rating is required."}), 400

    movie = get_or_create_movie(int(tmdb_id))
    if not movie:
        return jsonify({"error": f"Movie with TMDB ID {tmdb_id} not found."}), 404

    existing = Rating.query.filter_by(user_id=user_id, movie_id=movie.id).first()
    if existing:
        existing.rating = rating_num
        db.session.commit()
        return jsonify({
            "message": "Rating updated successfully.",
            "rating": existing.to_dict()
        }), 200
    else:
        new_rating = Rating(
            user_id=user_id,
            movie_id=movie.id,
            rating=rating_num
        )
        db.session.add(new_rating)
        db.session.commit()
        return jsonify({
            "message": "Rating created successfully.",
            "rating": new_rating.to_dict()
        }), 201


@ratings_bp.route("", methods=["GET"])
@jwt_required()
def get_user_ratings():
    user_id = int(get_jwt_identity())
    ratings = (
        Rating.query.filter_by(user_id=user_id)
        .order_by(Rating.updated_at.desc())
        .all()
    )
    results = []
    for r in ratings:
        item = r.to_dict()
        item["movie"] = r.movie.to_dict() if r.movie else None
        results.append(item)

    return jsonify({
        "total": len(results),
        "ratings": results
    }), 200
