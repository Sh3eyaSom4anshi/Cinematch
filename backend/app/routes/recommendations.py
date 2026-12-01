from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.recommendation_service import RecommendationService

recommendations_bp = Blueprint("recommendations", __name__, url_prefix="/api/recommendations")


@recommendations_bp.route("", methods=["GET"])
@jwt_required(optional=True)
def get_recommendations():
    user_id = get_jwt_identity()
    uid = int(user_id) if user_id else None

    mood = request.args.get("mood")
    context = request.args.get("context")
    genre = request.args.get("genre")
    limit = max(1, min(50, int(request.args.get("limit", 16))))

    results = RecommendationService.get_recommendations_for_user(
        user_id=uid,
        mood=mood,
        context=context,
        genre=genre,
        top_n=limit
    )
    return jsonify({
        "personalized": uid is not None,
        "mood": mood,
        "context": context,
        "genre": genre,
        "total_results": len(results),
        "results": results,
    }), 200


@recommendations_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard():
    """Personalized Recommendation Dashboard endpoint with 6 curated rails."""
    user_id = int(get_jwt_identity())
    dashboard_data = RecommendationService.get_user_dashboard(user_id)
    return jsonify(dashboard_data), 200


@recommendations_bp.route("/similar/<int:tmdb_id>", methods=["GET"])
def get_similar(tmdb_id: int):
    limit = max(1, min(30, int(request.args.get("limit", 10))))
    similar = RecommendationService.get_similar_movies(tmdb_id, top_n=limit)
    return jsonify({
        "tmdb_id": tmdb_id,
        "total_results": len(similar),
        "results": similar
    }), 200


@recommendations_bp.route("/mood", methods=["POST"])
@jwt_required(optional=True)
def get_mood_recommendations():
    user_id = get_jwt_identity()
    uid = int(user_id) if user_id else None

    data = request.get_json(silent=True) or {}
    mood = data.get("mood")
    context = data.get("context")
    limit = max(1, min(50, int(data.get("limit", 16))))

    results = RecommendationService.get_recommendations_for_user(
        user_id=uid,
        mood=mood,
        context=context,
        top_n=limit,
        exclude_liked=(context != "rewatch")
    )
    return jsonify({
        "selected_mood": mood,
        "selected_context": context,
        "personalized": uid is not None,
        "total_results": len(results),
        "results": results
    }), 200


@recommendations_bp.route("/mood-context", methods=["POST"])
@jwt_required(optional=True)
def get_mood_context_recommendations():
    return get_mood_recommendations()


@recommendations_bp.route("/discrete-math", methods=["GET"])
@jwt_required(optional=True)
def get_discrete_math():
    user_id = get_jwt_identity()
    uid = int(user_id) if user_id else None
    summary = RecommendationService.get_discrete_math_summary(uid)
    return jsonify(summary), 200
