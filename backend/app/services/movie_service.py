from typing import Optional, List, Dict, Any
import pandas as pd
from app.extensions import db
from app.models.movie import Movie
from ml.recommendation_engine import get_engine


class MovieService:
    _cached_base_categories: Optional[Dict[str, Any]] = None

    @staticmethod
    def get_by_id(identifier: Any) -> Optional[Dict[str, Any]]:
        """Retrieve movie by TMDB ID, internal ID, or IMDb ID."""
        engine = get_engine()
        return engine.get_movie_by_id(identifier)

    @staticmethod
    def get_by_tmdb_id(tmdb_id: int) -> Optional[Dict[str, Any]]:
        """Get movie by TMDB ID from DB or fall back to ML engine."""
        movie = Movie.query.filter_by(tmdb_id=tmdb_id).first()
        if movie:
            return movie.to_dict()
        engine = get_engine()
        return engine.get_movie_by_id(tmdb_id)

    @staticmethod
    def search_movies(
        query: Optional[str] = None,
        genre: Optional[str] = None,
        director: Optional[str] = None,
        actor: Optional[str] = None,
        year: Optional[int] = None,
        language: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
        sort_by: str = "popularity.desc"
    ) -> Dict[str, Any]:
        """Multi-attribute catalogue search with pagination and sorting."""
        engine = get_engine()
        return engine.search_movies(
            query=query,
            genre=genre,
            director=director,
            actor=actor,
            year=year,
            language=language,
            page=page,
            limit=limit,
            sort_by=sort_by
        )

    @staticmethod
    def autocomplete(query: str, limit: int = 8) -> List[Dict[str, Any]]:
        """Fast autocomplete for search-as-you-type."""
        if not query or len(query.strip()) < 1:
            return []
        engine = get_engine()
        df = engine.movies_df
        q = query.strip().casefold()

        # Prefix matches first, then contains
        prefix_mask = df["title"].astype(str).str.casefold().str.startswith(q)
        contains_mask = df["title"].astype(str).str.casefold().str.contains(q, regex=False) & ~prefix_mask
        
        matches = pd.concat([df[prefix_mask], df[contains_mask]]).head(limit)
        results = []
        for _, r in matches.iterrows():
            m_dict = engine._format_movie_dict(r.to_dict())
            results.append({
                "id": m_dict["id"],
                "tmdb_id": m_dict["tmdb_id"],
                "imdb_id": m_dict["imdb_id"],
                "title": m_dict["title"],
                "release_year": m_dict["release_year"],
                "imdb_rating": m_dict["imdb_rating"],
                "vote_average": m_dict["vote_average"],
                "genres": m_dict["genres"][:3] if m_dict.get("genres") else [],
                "poster_url": m_dict["poster_url"],
            })
        return results

    @staticmethod
    def get_all_genres() -> List[str]:
        """Return unique list of movie genres."""
        engine = get_engine()
        all_genres = set()
        for g_list in engine.movies_df["genres"]:
            if isinstance(g_list, list):
                all_genres.update(g_list)
        return sorted([g for g in all_genres if g and g != "(no genres listed)"])

    @classmethod
    def get_categories(cls, user_id: Optional[int] = None) -> Dict[str, Any]:
        """Fetch all 11 curated sections for the home discovery feed with in-memory caching."""
        if cls._cached_base_categories is None:
            cls._cached_base_categories = cls._compute_base_categories()

        if not user_id:
            return cls._cached_base_categories

        # If user_id is provided, start with base categories and personalize user-specific sections
        feed = dict(cls._cached_base_categories)
        try:
            from app.services.recommendation_service import RecommendationService
            feed["recommended_for_you"] = RecommendationService.get_recommendations_for_user(
                user_id=user_id, top_n=16
            )
            interactions = RecommendationService.get_user_interactions_payload(user_id)
            liked = [i for i in interactions if i.get("action") in ("like", "watched") or (i.get("rating") or 0) >= 7.0]
            if liked:
                engine = get_engine()
                target_tmdb = liked[-1]["tmdb_id"]
                target_movie = engine.get_movie_by_id(target_tmdb)
                if target_movie:
                    feed["because_you_watched"] = {
                        "source_movie_title": target_movie["title"],
                        "movies": engine.get_similar_movies(target_tmdb, top_n=16),
                    }
        except Exception:
            pass
        return feed

    @classmethod
    def _compute_base_categories(cls) -> Dict[str, Any]:
        """Compute the base 11 curated discovery rails once and cache in memory."""
        engine = get_engine()
        df = engine.movies_df

        def fmt_list(dataframe, n=15):
            return [
                engine._format_movie_dict(r.to_dict())
                for _, r in dataframe.head(n).iterrows()
            ]

        # 1. Hero Spotlight: high visual appeal with valid poster and high popularity/rating
        hero_df = df[
            df["poster_path"].notna() & 
            (df["tmdb_popularity"] > 5) & 
            (df["vote_average"] >= 7.5)
        ].sort_values("tmdb_popularity", ascending=False)
        hero_spotlight = fmt_list(hero_df, 5)

        # 2. Trending Now
        trending_df = df.sort_values(by=["tmdb_popularity", "imdb_votes"], ascending=[False, False])
        trending = fmt_list(trending_df, 16)

        # 3. Popular on CineMatch
        popular_df = df.sort_values(by="imdb_votes", ascending=False)
        popular = fmt_list(popular_df, 16)

        # 4. Highest Rated (IMDb rating >= 8.0 with significant votes)
        highest_df = df[
            (df["imdb_rating"] >= 8.0) & 
            (df["imdb_votes"] >= 20000)
        ].sort_values(by="imdb_rating", ascending=False)
        highest_rated = fmt_list(highest_df, 16)

        # 5. Recently Released (year >= 2020)
        recent_df = df[df["release_year"] >= 2020].sort_values(
            by=["release_year", "imdb_rating"], ascending=[False, False]
        )
        recently_released = fmt_list(recent_df, 16)

        # 6. Recommended For You (Curated base recommendation for anonymous visitors)
        from app.services.recommendation_service import RecommendationService
        recommended_for_you = RecommendationService.get_recommendations_for_user(
            user_id=None, top_n=16
        )

        # 7. Because You Watched
        because_you_watched = []
        source_movie_title = None
        target_movie = engine.get_movie_by_id(27205) or engine.get_movie_by_id(155)  # Inception or Dark Knight
        if target_movie:
            source_movie_title = target_movie["title"]
            because_you_watched = engine.get_similar_movies(target_movie["tmdb_id"], top_n=16)

        # 8. Popular Among Users (MovieLens collaborative interaction volume)
        ml_popular_df = df[df["movielens_id"].notna()].sort_values(by="imdb_votes", ascending=False)
        popular_among_users = fmt_list(ml_popular_df, 16)

        # 9. Explore by Genre (curated popular genres)
        genre_categories = {}
        target_genres = ["Action", "Sci-Fi", "Drama", "Comedy", "Thriller", "Animation"]
        for g in target_genres:
            g_df = df[
                df["genres"].apply(lambda glist: isinstance(glist, list) and g in glist)
            ].sort_values(by="imdb_votes", ascending=False)
            genre_categories[g.lower()] = fmt_list(g_df, 12)

        # 10. Hidden Gems (IMDb rating >= 7.8, votes between 2,000 and 60,000)
        hidden_gems_df = df[
            (df["imdb_rating"] >= 7.8) & 
            (df["imdb_votes"] >= 2000) & 
            (df["imdb_votes"] <= 60000)
        ].sort_values(by="imdb_rating", ascending=False)
        hidden_gems = fmt_list(hidden_gems_df, 16)

        # 11. Continue Discovering: Regional & International Cinema
        indian_langs = ["hi", "te", "ta", "ml", "kn", "mr", "bn"]
        indian_cinema = fmt_list(
            df[df["original_language"].isin(indian_langs)].sort_values(by="imdb_rating", ascending=False),
            16
        )
        korean_cinema = fmt_list(
            df[df["original_language"] == "ko"].sort_values(by="imdb_rating", ascending=False),
            16
        )
        international_cinema = fmt_list(
            df[df["original_language"].isin(["ja", "fr", "es", "de", "it"])].sort_values(by="imdb_rating", ascending=False),
            16
        )

        return {
            "hero_spotlight": hero_spotlight,
            "trending": trending,
            "top_rated": highest_rated,
            "popular": popular,
            "highest_rated": highest_rated,
            "recently_released": recently_released,
            "recommended_for_you": recommended_for_you,
            "because_you_watched": {
                "source_movie_title": source_movie_title,
                "movies": because_you_watched,
            },
            "popular_among_users": popular_among_users,
            "explore_by_genre": genre_categories,
            "hidden_gems": hidden_gems,
            "indian_cinema": indian_cinema,
            "korean_cinema": korean_cinema,
            "international_cinema": international_cinema,
            "continue_discovering": {
                "indian_cinema": indian_cinema,
                "korean_cinema": korean_cinema,
                "international_cinema": international_cinema,
            },
        }
