from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import pandas as pd
import numpy as np
from app.extensions import db
from app.models.rating import Rating
from app.models.interaction import Interaction
from app.models.user import User
from ml.recommendation_engine import get_engine, jaccard_similarity

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")

_cached_analytics = None


@analytics_bp.route("", methods=["GET"])
@jwt_required(optional=True)
def get_analytics():
    global _cached_analytics
    if _cached_analytics is not None:
        return jsonify(_cached_analytics), 200

    engine = get_engine()
    df = engine.movies_df

    # 1. Catalog Statistics
    total_movies = len(df)
    total_imdb_linked = int(df["imdb_id"].notna().sum())
    total_ml_linked = int(df["movielens_id"].notna().sum())
    avg_rating = round(float(df["imdb_rating"].dropna().mean()), 2)
    max_rating = round(float(df["imdb_rating"].dropna().max()), 1)

    # 2. Genre Distribution (fast pass over precomputed formatted records)
    genre_counts = {}
    genre_ratings = {}
    for rec in engine._formatted_records:
        glist = rec.get("genres", [])
        r = rec.get("imdb_rating")
        for g in glist:
            if g and g != "(no genres listed)":
                genre_counts[g] = genre_counts.get(g, 0) + 1
                if r is not None:
                    genre_ratings.setdefault(g, []).append(float(r))

    genre_distribution = []
    for g, count in sorted(genre_counts.items(), key=lambda x: x[1], reverse=True)[:15]:
        avg_g_rating = round(sum(genre_ratings.get(g, [7.0])) / len(genre_ratings.get(g, [1])), 2)
        genre_distribution.append({
            "genre": g,
            "count": count,
            "average_rating": avg_g_rating,
        })

    # 3. Rating Distribution Histogram
    ratings_clean = df["imdb_rating"].dropna()
    rating_buckets = [
        {"range": "0.0 - 4.9", "count": int((ratings_clean < 5.0).sum())},
        {"range": "5.0 - 5.9", "count": int(((ratings_clean >= 5.0) & (ratings_clean < 6.0)).sum())},
        {"range": "6.0 - 6.9", "count": int(((ratings_clean >= 6.0) & (ratings_clean < 7.0)).sum())},
        {"range": "7.0 - 7.9", "count": int(((ratings_clean >= 7.0) & (ratings_clean < 8.0)).sum())},
        {"range": "8.0 - 8.9", "count": int(((ratings_clean >= 8.0) & (ratings_clean < 9.0)).sum())},
        {"range": "9.0 - 10.0", "count": int((ratings_clean >= 9.0).sum())},
    ]

    # 4. Release Era Distribution
    years_clean = df["release_year"].dropna()
    era_distribution = [
        {"era": "Classic (< 1970)", "count": int((years_clean < 1970).sum())},
        {"era": "1970 - 1989", "count": int(((years_clean >= 1970) & (years_clean < 1990)).sum())},
        {"era": "1990 - 1999", "count": int(((years_clean >= 1990) & (years_clean < 2000)).sum())},
        {"era": "2000 - 2009", "count": int(((years_clean >= 2000) & (years_clean < 2010)).sum())},
        {"era": "2010 - 2019", "count": int(((years_clean >= 2010) & (years_clean < 2020)).sum())},
        {"era": "2020 - Present", "count": int((years_clean >= 2020).sum())},
    ]

    # 5. Discrete Mathematics Metrics
    # Sample movie pairs for Jaccard set calculation
    movie_a = engine.get_movie_by_id(27205) or df.iloc[0].to_dict()  # Inception
    movie_b = engine.get_movie_by_id(157336) or df.iloc[1].to_dict() # Interstellar
    set_a = set(movie_a.get("genres", []))
    set_b = set(movie_b.get("genres", []))
    jaccard_val = jaccard_similarity(set_a, set_b)

    cf_users = 610
    cf_items = engine.cf_item_user_matrix.shape[0] if engine.cf_item_user_matrix is not None else 9724
    cf_ratings_count = 100836

    discrete_math = {
        "set_theory": {
            "title": "Set Theory & Jaccard Metric",
            "formula": "J(A, B) = |A ∩ B| / |A ∪ B|",
            "sample_pair": {
                "movie_1": movie_a.get("title"),
                "set_1": list(set_a),
                "movie_2": movie_b.get("title"),
                "set_2": list(set_b),
                "intersection": list(set_a & set_b),
                "union": list(set_a | set_b),
                "jaccard_similarity": round(jaccard_val, 4),
            }
        },
        "relations": {
            "title": "Binary Relations & Interaction Spaces",
            "definition": "Relation R ⊆ U × M connects users to movies. Attributes include action ∈ {like, dislike, watched} and rating ∈ [0.5, 10.0].",
            "properties": ["Anti-reflexive", "Asymmetric", "Sparse Heterogeneous Relation"],
            "sparsity": f"{round((1 - (cf_ratings_count / (cf_users * cf_items))) * 100, 2)}% sparse",
        },
        "bipartite_graph": {
            "title": "Bipartite Graph Theory",
            "model": "G = (U ∪ M, E) where U ∩ M = ∅ and every edge e = (u, m) connects a user to a movie.",
            "total_nodes": cf_users + total_movies,
            "user_partition_size": cf_users,
            "movie_partition_size": total_movies,
            "total_edges": cf_ratings_count,
            "average_movie_degree": round(cf_ratings_count / total_movies, 2),
            "average_user_degree": round(cf_ratings_count / cf_users, 2),
        },
        "vector_spaces": {
            "title": "Vector Spaces & Metric Geometry",
            "dimensions": 25000,
            "metric": "Cosine Distance d(u, v) = 1 - (u · v) / (||u|| ||v||)",
            "weights": {
                "content_similarity": 0.40,
                "collaborative_filtering": 0.25,
                "user_preferences": 0.15,
                "mood_alignment": 0.10,
                "viewing_context": 0.05,
                "normalized_rating": 0.05,
            }
        }
    }

    _cached_analytics = {
        "catalog_stats": {
            "total_movies": total_movies,
            "total_imdb_linked": total_imdb_linked,
            "total_movielens_linked": total_ml_linked,
            "average_imdb_rating": avg_rating,
            "max_imdb_rating": max_rating,
            "collaborative_ratings_count": cf_ratings_count,
            "collaborative_user_count": cf_users,
        },
        "genre_distribution": genre_distribution,
        "rating_distribution": rating_buckets,
        "era_distribution": era_distribution,
        "discrete_mathematics": discrete_math,
    }
    return jsonify(_cached_analytics), 200
