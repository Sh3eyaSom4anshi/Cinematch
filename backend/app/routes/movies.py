from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.services.movie_service import MovieService
from app.services.recommendation_service import RecommendationService
from app.models.interaction import Interaction
from app.models.rating import Rating
from app.models.watchlist import Watchlist
from app.models.movie import Movie
from app.models.search_history import SearchHistory

movies_bp = Blueprint("movies", __name__, url_prefix="/api/movies")


@movies_bp.route("", methods=["GET"])
def get_movies():
    query = request.args.get("q")
    genre = request.args.get("genre")
    director = request.args.get("director")
    actor = request.args.get("actor")
    year = request.args.get("year")
    language = request.args.get("language")
    sort_by = request.args.get("sort_by", "popularity.desc")
    page = max(1, int(request.args.get("page", 1)))
    limit = max(1, min(50, int(request.args.get("limit", 20))))

    data = MovieService.search_movies(
        query=query,
        genre=genre,
        director=director,
        actor=actor,
        year=int(year) if year and year.isdigit() else None,
        language=language,
        page=page,
        limit=limit,
        sort_by=sort_by
    )
    return jsonify(data), 200


@movies_bp.route("/search", methods=["GET"])
@jwt_required(optional=True)
def search_movies():
    query = request.args.get("q", "").strip()
    genre = request.args.get("genre")
    director = request.args.get("director")
    actor = request.args.get("actor")
    year = request.args.get("year")
    language = request.args.get("language")
    sort_by = request.args.get("sort_by", "popularity.desc")
    page = max(1, int(request.args.get("page", 1)))
    limit = max(1, min(50, int(request.args.get("limit", 20))))

    user_id = get_jwt_identity()
    if user_id and query and len(query) >= 2:
        try:
            # Record search history
            sh = SearchHistory(user_id=int(user_id), query=query)
            db.session.add(sh)
            db.session.commit()
        except Exception:
            db.session.rollback()

    data = MovieService.search_movies(
        query=query,
        genre=genre,
        director=director,
        actor=actor,
        year=int(year) if year and year.isdigit() else None,
        language=language,
        page=page,
        limit=limit,
        sort_by=sort_by
    )
    return jsonify(data), 200


@movies_bp.route("/autocomplete", methods=["GET"])
def autocomplete():
    query = request.args.get("q", "").strip()
    limit = max(1, min(15, int(request.args.get("limit", 8))))
    results = MovieService.autocomplete(query, limit=limit)
    return jsonify({"results": results}), 200


@movies_bp.route("/searches/popular", methods=["GET"])
def popular_searches():
    """Return top search queries or trending suggestions."""
    suggestions = [
        "Inception", "Interstellar", "The Dark Knight", "Parasite",
        "Pulp Fiction", "Avengers", "Oppenheimer", "Dune",
        "Spirited Away", "Whiplash", "Spider-Man", "Fight Club"
    ]
    return jsonify({"searches": suggestions}), 200


@movies_bp.route("/searches/recent", methods=["GET"])
@jwt_required()
def recent_searches():
    user_id = int(get_jwt_identity())
    recent = (
        SearchHistory.query.filter_by(user_id=user_id)
        .order_by(SearchHistory.created_at.desc())
        .limit(10)
        .all()
    )
    # Deduplicate while preserving order
    seen = set()
    unique_searches = []
    for s in recent:
        if s.query.casefold() not in seen:
            seen.add(s.query.casefold())
            unique_searches.append({"id": s.id, "query": s.query, "created_at": s.created_at.isoformat() if s.created_at else None})

    return jsonify({"searches": unique_searches}), 200


@movies_bp.route("/genres", methods=["GET"])
def get_genres():
    genres = MovieService.get_all_genres()
    return jsonify({"genres": genres}), 200


@movies_bp.route("/categories", methods=["GET"])
@jwt_required(optional=True)
def get_categories():
    user_id = get_jwt_identity()
    uid = int(user_id) if user_id else None
    categories = MovieService.get_categories(user_id=uid)
    return jsonify(categories), 200


@movies_bp.route("/<int:tmdb_id>", methods=["GET"])
@jwt_required(optional=True)
def get_movie(tmdb_id: int):
    movie_dict = MovieService.get_by_tmdb_id(tmdb_id)
    if not movie_dict:
        # Fall back to resolving by internal id or movielens id
        movie_dict = MovieService.get_by_id(tmdb_id)
        if not movie_dict:
            return jsonify({"error": f"Movie with ID {tmdb_id} not found."}), 404

    # Check user context if authenticated
    user_id = get_jwt_identity()
    user_state = {
        "is_liked": False,
        "is_disliked": False,
        "in_watchlist": False,
        "user_rating": None,
    }

    if user_id:
        uid = int(user_id)
        db_movie = Movie.query.filter_by(tmdb_id=movie_dict["tmdb_id"]).first()
        if db_movie:
            inter = Interaction.query.filter_by(user_id=uid, movie_id=db_movie.id).order_by(Interaction.id.desc()).first()
            if inter:
                user_state["is_liked"] = (inter.action == "like")
                user_state["is_disliked"] = (inter.action == "dislike")

            rat = Rating.query.filter_by(user_id=uid, movie_id=db_movie.id).first()
            if rat:
                user_state["user_rating"] = rat.rating

            wl = Watchlist.query.filter_by(user_id=uid, movie_id=db_movie.id).first()
            if wl:
                user_state["in_watchlist"] = True

    movie_dict["user_state"] = user_state
    return jsonify(movie_dict), 200


@movies_bp.route("/<int:tmdb_id>/similar", methods=["GET"])
def get_similar(tmdb_id: int):
    limit = max(1, min(30, int(request.args.get("limit", 10))))
    similar = RecommendationService.get_similar_movies(tmdb_id, top_n=limit)
    return jsonify({
        "tmdb_id": tmdb_id,
        "total_results": len(similar),
        "results": similar
    }), 200
