from typing import Optional, List, Dict, Any
import numpy as np
import pandas as pd
from app.extensions import db
from app.models.interaction import Interaction
from app.models.rating import Rating
from app.models.movie import Movie
from app.models.user_preference import UserPreference
from ml.recommendation_engine import get_engine, jaccard_similarity


class RecommendationService:
    @staticmethod
    def get_user_interactions_payload(user_id: Optional[int]) -> List[Dict[str, Any]]:
        """Retrieve real interaction history from database for a user."""
        if not user_id:
            return []

        interactions = Interaction.query.filter_by(user_id=user_id).order_by(Interaction.created_at.asc()).all()
        ratings = Rating.query.filter_by(user_id=user_id).all()

        history_map: Dict[int, Dict[str, Any]] = {}

        # 1. Process explicit interactions
        for inter in interactions:
            if inter.movie:
                tmdb_id = inter.movie.tmdb_id
                history_map[tmdb_id] = {
                    "tmdb_id": tmdb_id,
                    "title": inter.movie.title,
                    "action": inter.action,
                    "rating": None,
                }

        # 2. Augment with user ratings
        for r in ratings:
            if r.movie:
                tmdb_id = r.movie.tmdb_id
                if tmdb_id in history_map:
                    history_map[tmdb_id]["rating"] = r.rating
                else:
                    action = "like" if r.rating >= 7.0 else ("dislike" if r.rating <= 4.0 else "watched")
                    history_map[tmdb_id] = {
                        "tmdb_id": tmdb_id,
                        "title": r.movie.title,
                        "action": action,
                        "rating": r.rating,
                    }

        return list(history_map.values())

    @staticmethod
    def get_recommendations_for_user(
        user_id: Optional[int],
        mood: Optional[str] = None,
        context: Optional[str] = None,
        top_n: int = 12,
        exclude_liked: bool = True
    ) -> List[Dict[str, Any]]:
        """Generate personalized recommendations using MySQL interaction history."""
        engine = get_engine()
        interactions = RecommendationService.get_user_interactions_payload(user_id)

        # Incorporate user preferences if available
        if user_id:
            pref = UserPreference.query.filter_by(user_id=user_id).first()
            if pref:
                fav_genres = pref.get_favorite_genres()
                # If interactions are few, seed user profile with explicit favorite genres
                if len(interactions) < 3 and fav_genres:
                    for g in fav_genres:
                        interactions.append({
                            "genres": [g],
                            "action": "like",
                            "rating": 9.0,
                        })

        return engine.get_personalized_recommendations(
            user_interactions=interactions,
            mood=mood,
            context=context,
            top_n=top_n,
            exclude_liked=exclude_liked
        )

    @staticmethod
    def get_similar_movies(identifier: Any, top_n: int = 10) -> List[Dict[str, Any]]:
        """Get similar movies with Discrete Math Jaccard and Cosine explanations."""
        engine = get_engine()
        return engine.get_similar_movies(identifier, top_n=top_n, include_explanation=True)

    @staticmethod
    def get_user_genre_profile(user_id: int) -> Dict[str, float]:
        """Compute genre preference profile vector for authenticated user."""
        engine = get_engine()
        interactions = RecommendationService.get_user_interactions_payload(user_id)
        profile = engine.build_user_profile(interactions)

        # Boost with explicitly selected favorite genres from onboarding
        pref = UserPreference.query.filter_by(user_id=user_id).first()
        if pref:
            fav_genres = pref.get_favorite_genres()
            for g in fav_genres:
                profile[g] = profile.get(g, 0.0) + 2.5

        return profile

    @staticmethod
    def get_user_dashboard(user_id: int) -> Dict[str, Any]:
        """
        Produce a 6-rail personalized dashboard tailored to the user:
        1. recommended_for_you: Hybrid CF + Content recommendations
        2. because_you_watched: Similar movies to user's highest rated/last watched film
        3. based_on_taste: Tailored strictly to user's genre preference vector
        4. favourite_genres: Top genres with matching titles
        5. trending_in_genres: Trending movies within top genres
        6. continue_exploring: Hidden gems & international discoveries
        """
        engine = get_engine()
        df = engine.movies_df
        interactions = RecommendationService.get_user_interactions_payload(user_id)
        genre_profile = RecommendationService.get_user_genre_profile(user_id)

        # Top genres
        sorted_genres = sorted(genre_profile.items(), key=lambda x: x[1], reverse=True)
        top_genres = [g for g, s in sorted_genres if s > 0][:3]
        if not top_genres:
            top_genres = ["Action", "Sci-Fi", "Drama"]

        # 1. Recommended For You (Hybrid)
        recommended_for_you = RecommendationService.get_recommendations_for_user(
            user_id=user_id, top_n=16, exclude_liked=True
        )

        # 2. Because You Watched
        because_you_watched = []
        source_title = None
        liked = [i for i in interactions if i.get("action") in ("like", "watched") or (i.get("rating") or 0) >= 7.0]
        if liked:
            last_item = liked[-1]
            source_movie = engine.get_movie_by_id(last_item["tmdb_id"])
            if source_movie:
                source_title = source_movie["title"]
                because_you_watched = engine.get_similar_movies(source_movie["tmdb_id"], top_n=16)

        if not because_you_watched:
            # Fallback
            source_movie = engine.get_movie_by_id(27205) or engine.get_movie_by_id(155)
            if source_movie:
                source_title = source_movie["title"]
                because_you_watched = engine.get_similar_movies(source_movie["tmdb_id"], top_n=16)

        # 3. Based On Your Taste (high genre vector alignment)
        taste_movies = []
        if top_genres:
            g_lead = top_genres[0]
            g_mask = df["genres"].apply(lambda gl: isinstance(gl, list) and g_lead in gl)
            taste_df = df[g_mask].sort_values(by=["imdb_rating", "imdb_votes"], ascending=[False, False])
            taste_movies = [
                engine._format_movie_dict(r.to_dict())
                for _, r in taste_df.head(16).iterrows()
            ]

        # 4. Trending in Favorite Genres
        trending_in_genres = []
        if top_genres:
            multi_genre_mask = df["genres"].apply(
                lambda gl: isinstance(gl, list) and any(tg in gl for tg in top_genres)
            )
            trend_df = df[multi_genre_mask].sort_values(by=["tmdb_popularity", "imdb_votes"], ascending=[False, False])
            trending_in_genres = [
                engine._format_movie_dict(r.to_dict())
                for _, r in trend_df.head(16).iterrows()
            ]

        # 5. Continue Exploring: High-rated International & Hidden Gems
        gems_df = df[
            (df["imdb_rating"] >= 7.8) &
            (df["imdb_votes"] >= 2000) &
            (df["imdb_votes"] <= 60000)
        ].sort_values(by="imdb_rating", ascending=False)
        continue_exploring = [
            engine._format_movie_dict(r.to_dict())
            for _, r in gems_df.head(16).iterrows()
        ]

        return {
            "top_genres": [{"genre": g, "score": round(s, 2)} for g, s in sorted_genres[:5]],
            "recommended_for_you": recommended_for_you,
            "because_you_watched": {
                "source_title": source_title,
                "movies": because_you_watched,
            },
            "based_on_taste": {
                "leading_genre": top_genres[0] if top_genres else "General",
                "movies": taste_movies,
            },
            "trending_in_genres": trending_in_genres,
            "continue_exploring": continue_exploring,
        }

    @staticmethod
    def get_discrete_math_summary(user_id: Optional[int] = None) -> Dict[str, Any]:
        """
        Explain Discrete Mathematics concepts used in this recommendation system:
        1. Sets: Movie genres and tags represented as sets; Jaccard similarity.
        2. Relations: User-to-movie interaction relation R ⊆ U × M.
        3. Graph Theory: Bipartite graph G = (U, M, E) of users and movies.
        4. Vectors & Metric Spaces: TF-IDF feature space and Cosine Similarity cos(u, v).
        """
        engine = get_engine()
        interactions = RecommendationService.get_user_interactions_payload(user_id) if user_id else []

        # Example sets from sample movies
        movie_a = engine.movies_df.iloc[0]
        movie_b = engine.movies_df.iloc[1]
        set_a = set(movie_a.get("genres", []))
        set_b = set(movie_b.get("genres", []))
        jaccard_val = jaccard_similarity(set_a, set_b)

        # Graph node degrees
        total_movies = len(engine.movies_df)
        interaction_count = len(interactions)

        return {
            "discrete_mathematics_concepts": {
                "set_theory": {
                    "definition": "Genres and keywords are formalized as finite sets G_i ⊆ U_genres.",
                    "jaccard_metric": "J(A, B) = |A ∩ B| / |A ∪ B|",
                    "sample_calculation": {
                        "movie_A": f"{movie_a['title']} - Genres: {list(set_a)}",
                        "movie_B": f"{movie_b['title']} - Genres: {list(set_b)}",
                        "intersection": list(set_a & set_b),
                        "union": list(set_a | set_b),
                        "jaccard_similarity": round(jaccard_val, 4),
                    }
                },
                "relations": {
                    "definition": "User-movie interactions constitute a binary relation R ⊆ User × Movie with attributes {like, dislike, skip, watched, rating}.",
                    "properties": "Anti-reflexive, non-symmetric, heterogeneous relation.",
                    "user_relation_cardinality": interaction_count,
                },
                "graph_theory": {
                    "model": "Bipartite graph G = (V, E) with partitions Users U and Movies M (U ∩ M = ∅). Edge e = (u, m) ∈ E exists if user u interacted with movie m.",
                    "user_node_degree": interaction_count,
                    "catalogue_nodes": total_movies,
                },
                "vector_spaces": {
                    "vector_space": "ℝ^25000 term-frequency inverse-document-frequency (TF-IDF) feature vectors with L2 normalization.",
                    "metric": "Cosine Similarity: cos(θ) = (A · B) / (||A|| ||B||)",
                    "scoring_formula": "Final Score = 0.40·ContentSim + 0.25·CollabSim + 0.15·UserPref + 0.10·MoodMatch + 0.05·ContextMatch + 0.05·RatingNorm",
                }
            }
        }
