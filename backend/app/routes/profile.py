from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.user import User
from app.models.interaction import Interaction
from app.models.rating import Rating
from app.models.watchlist import Watchlist
from app.models.user_preference import UserPreference
from app.routes.interactions import get_or_create_movie
from app.services.recommendation_service import RecommendationService

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


@profile_bp.route("", methods=["GET"])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    # Calculate real profile metrics from database
    genre_scores = RecommendationService.get_user_genre_profile(user_id)
    sorted_genres = sorted(genre_scores.items(), key=lambda x: x[1], reverse=True)
    top_genres = [{"genre": g, "score": round(s, 2)} for g, s in sorted_genres if s > 0][:5]

    likes_count = Interaction.query.filter_by(user_id=user_id, action="like").count()
    ratings_count = Rating.query.filter_by(user_id=user_id).count()
    watchlist_count = Watchlist.query.filter_by(user_id=user_id).count()

    pref = UserPreference.query.filter_by(user_id=user_id).first()

    return jsonify({
        "user": user.to_dict(),
        "preferences": pref.to_dict() if pref else None,
        "top_genres": top_genres,
        "likes_count": likes_count,
        "ratings_count": ratings_count,
        "watchlist_count": watchlist_count,
    }), 200


@profile_bp.route("", methods=["PUT"])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    name = data.get("name")
    avatar = data.get("avatar")

    if name and name.strip():
        user.name = name.strip()
    if avatar is not None:
        user.avatar = str(avatar).strip()

    db.session.commit()
    return jsonify({
        "message": "Profile updated successfully.",
        "user": user.to_dict(),
    }), 200


@profile_bp.route("/preferences", methods=["GET"])
@jwt_required()
def get_preferences():
    user_id = int(get_jwt_identity())
    pref = UserPreference.query.filter_by(user_id=user_id).first()
    if not pref:
        pref = UserPreference(user_id=user_id, favorite_genres="[]", onboarded=False)
        db.session.add(pref)
        db.session.commit()
    return jsonify(pref.to_dict()), 200


@profile_bp.route("/preferences", methods=["POST", "PUT"])
@jwt_required()
def update_preferences():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    pref = UserPreference.query.filter_by(user_id=user_id).first()
    if not pref:
        pref = UserPreference(user_id=user_id)
        db.session.add(pref)

    if "favorite_genres" in data:
        pref.set_favorite_genres(data["favorite_genres"])
    if "preferred_mood" in data:
        pref.preferred_mood = data["preferred_mood"]
    if "preferred_context" in data:
        pref.preferred_context = data["preferred_context"]
    if "onboarded" in data:
        pref.onboarded = bool(data["onboarded"])

    db.session.commit()
    return jsonify({
        "message": "Preferences saved successfully.",
        "preferences": pref.to_dict(),
    }), 200


@profile_bp.route("/onboarding", methods=["POST"])
@jwt_required()
def complete_onboarding():
    """Complete cold-start onboarding by saving favorite genres and initial movies."""
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    genres = data.get("genres", [])
    movie_ids = data.get("movie_ids", [])  # list of tmdb_id or id

    pref = UserPreference.query.filter_by(user_id=user_id).first()
    if not pref:
        pref = UserPreference(user_id=user_id)
        db.session.add(pref)

    pref.set_favorite_genres(genres)
    pref.onboarded = True

    # Record initial liked movies into interactions
    for mid in movie_ids:
        try:
            m = get_or_create_movie(int(mid))
            if m:
                # Add like interaction if not exists
                existing = Interaction.query.filter_by(user_id=user_id, movie_id=m.id).first()
                if not existing:
                    inter = Interaction(user_id=user_id, movie_id=m.id, action="like")
                    db.session.add(inter)
        except Exception:
            pass

    db.session.commit()
    return jsonify({
        "message": "Onboarding completed successfully.",
        "preferences": pref.to_dict(),
    }), 200


@profile_bp.route("/stats", methods=["GET"])
@jwt_required()
def get_stats():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    total_interactions = Interaction.query.filter_by(user_id=user_id).count()
    likes = Interaction.query.filter_by(user_id=user_id, action="like").count()
    dislikes = Interaction.query.filter_by(user_id=user_id, action="dislike").count()
    watched = Interaction.query.filter_by(user_id=user_id, action="watched").count()
    watchlist_count = Watchlist.query.filter_by(user_id=user_id).count()

    ratings = Rating.query.filter_by(user_id=user_id).all()
    ratings_count = len(ratings)
    avg_rating = round(sum(r.rating for r in ratings) / ratings_count, 1) if ratings_count > 0 else 0.0

    genre_scores = RecommendationService.get_user_genre_profile(user_id)
    sorted_genres = sorted(genre_scores.items(), key=lambda x: x[1], reverse=True)

    recent_interactions = (
        Interaction.query.filter_by(user_id=user_id)
        .order_by(Interaction.created_at.desc())
        .limit(10)
        .all()
    )

    return jsonify({
        "user_id": user_id,
        "name": user.name,
        "email": user.email,
        "avatar": user.avatar,
        "joined_at": user.created_at.isoformat() if user.created_at else None,
        "counts": {
            "total_interactions": total_interactions,
            "likes": likes,
            "dislikes": dislikes,
            "watched": watched,
            "ratings": ratings_count,
            "watchlist": watchlist_count,
            "average_rating_given": avg_rating,
        },
        "genre_preferences": [
            {"genre": g, "score": round(s, 2)} for g, s in sorted_genres
        ],
        "recent_activity": [i.to_dict() for i in recent_interactions],
    }), 200
