"""
CineMatch Hybrid Recommendation Engine (Netflix × IMDb × MovieLens).
Enhanced ML architecture blending:
1. Content-Based TF-IDF Cosine Similarity (Overview, Genres, Keywords, Cast, Director)
2. MovieLens Collaborative Filtering (Item-Item Cosine Similarity on Centered Ratings Matrix)
3. User Interaction & Genre Preference Profile Vector
4. Dynamic Mood Matching & Context Rules (Quick Watch runtime bounds, Rewatch filters)
5. IMDb Acclaim & Rating Normalization

Preserves all existing APIs, weights, and Discrete Mathematics formalizations
while expanding to the 10,289 unified film catalogue.
"""

import os
import ast
import json
import math
import logging
from typing import List, Dict, Any, Optional, Tuple, Set
import numpy as np
import pandas as pd
import scipy.sparse as sp
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import joblib

logger = logging.getLogger(__name__)

# Base scoring weights: Content (30%), Collaborative (25%), User Pref (20%), Mood (10%), Context (5%), Rating (10%)
DEFAULT_WEIGHTS = {
    "content_weight": 0.30,
    "collaborative_weight": 0.25,
    "preference_weight": 0.20,
    "mood_weight": 0.10,
    "context_weight": 0.05,
    "rating_weight": 0.10,
}

# Action weights for user feedback
ACTION_WEIGHTS = {
    "like": 1.0,
    "dislike": -1.0,
    "skip": -0.25,
    "watched": 0.50,
}

# Mood-to-genre mappings
MOOD_GENRES = {
    "happy": ["Comedy", "Animation", "Family"],
    "romantic": ["Romance", "Comedy", "Drama"],
    "thrilling": ["Thriller", "Action", "Crime", "Mystery"],
    "emotional": ["Drama", "Romance"],
    "funny": ["Comedy", "Animation"],
    "relaxed": ["Comedy", "Family", "Music", "Animation"],
    "adventurous": ["Adventure", "Action", "Sci-Fi", "Fantasy", "Science Fiction"],
    "thought-provoking": ["Science Fiction", "Sci-Fi", "Drama", "Mystery"],
    "spooky": ["Horror", "Mystery", "Thriller"],
    "inspired": ["Drama", "Biography", "History", "Sport", "Documentary"],
}

# Context-to-genre mappings
CONTEXT_GENRES = {
    "solo": ["Drama", "Mystery", "Thriller"],
    "solo watching": ["Drama", "Mystery", "Thriller"],
    "date-night": ["Romance", "Comedy", "Drama"],
    "family": ["Family", "Animation", "Comedy", "Children"],
    "family time": ["Family", "Animation", "Comedy", "Children"],
    "friends": ["Comedy", "Action", "Adventure", "Horror"],
    "weekend": ["Adventure", "Comedy", "Action"],
    "weekend movie night": ["Adventure", "Comedy", "Action"],
    "late-night": ["Mystery", "Thriller", "Horror", "Drama"],
    "late night": ["Mystery", "Thriller", "Horror", "Drama"],
}


def make_poster_url(path: Optional[str]) -> Optional[str]:
    """Generate TMDB w500 poster URL from poster path."""
    if path is None or pd.isna(path):
        return None
    path_str = str(path).strip()
    if not path_str or path_str.lower() in ["none", "nan", ""]:
        return None
    if path_str.startswith("http://") or path_str.startswith("https://"):
        return path_str
    if not path_str.startswith("/"):
        path_str = "/" + path_str
    return f"https://image.tmdb.org/t/p/w500{path_str}"


def make_backdrop_url(path: Optional[str]) -> Optional[str]:
    """Generate TMDB w1280 backdrop URL from poster/backdrop path."""
    if path is None or pd.isna(path):
        return None
    path_str = str(path).strip()
    if not path_str or path_str.lower() in ["none", "nan", ""]:
        return None
    if path_str.startswith("http://") or path_str.startswith("https://"):
        return path_str
    if not path_str.startswith("/"):
        path_str = "/" + path_str
    return f"https://image.tmdb.org/t/p/w1280{path_str}"


def parse_list_field(val: Any) -> List[str]:
    """Safely parse stringified list or native list."""
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    if pd.isna(val) or not str(val).strip():
        return []
    val_str = str(val).strip()
    try:
        parsed = json.loads(val_str)
        if isinstance(parsed, list):
            return [str(x).strip() for x in parsed if str(x).strip()]
    except Exception:
        pass
    try:
        parsed = ast.literal_eval(val_str)
        if isinstance(parsed, list):
            return [str(x).strip() for x in parsed if str(x).strip()]
    except Exception:
        pass
    if "|" in val_str:
        return [p.strip() for p in val_str.split("|") if p.strip() and p.strip() != "(no genres listed)"]
    if "," in val_str:
        return [p.strip().strip("'\"") for p in val_str.split(",") if p.strip()]
    return [val_str] if val_str and val_str != "(no genres listed)" else []


def jaccard_similarity(set_a: Set[Any], set_b: Set[Any]) -> float:
    """Discrete Mathematics: Jaccard Similarity Coefficient J(A, B) = |A ∩ B| / |A ∪ B|."""
    if not set_a and not set_b:
        return 0.0
    intersection = len(set_a & set_b)
    union = len(set_a | set_b)
    return intersection / union if union > 0 else 0.0


class RecommendationEngine:
    """
    Singleton-capable recommendation engine providing hybrid (Content + Collaborative)
    recommendations, multi-attribute catalogue search, mood/context filtering,
    and Discrete Mathematics metrics.
    """

    def __init__(self, artifacts_dir: Optional[str] = None):
        self.movies_df: pd.DataFrame = pd.DataFrame()
        self.tfidf_matrix = None
        self.tfidf_vectorizer = None
        self.cf_item_user_matrix = None
        self.cf_movie_id_to_idx = {}
        self.cf_idx_to_movie_id = {}
        self.weights = DEFAULT_WEIGHTS.copy()

        # Lookups
        self.id_to_idx: Dict[int, int] = {}
        self.imdb_id_to_idx: Dict[str, int] = {}
        self.ml_id_to_idx: Dict[int, int] = {}
        self.tmdb_id_to_idx: Dict[int, int] = {}
        self.title_to_indices: Dict[str, List[int]] = {}

        # Precomputed fast-access structures (populated in load_artifacts)
        self._formatted_records: List[Dict[str, Any]] = []
        self._genre_sets: List[Set[str]] = []
        self._genre_lower_sets: List[Set[str]] = []
        self._all_genres: List[str] = []
        self._runtimes: np.ndarray = np.array([])
        self._ratings_norm: np.ndarray = np.array([])
        self._pop_boost: np.ndarray = np.array([])
        self._title_lower: Optional[pd.Series] = None
        self._overview_lower: Optional[pd.Series] = None
        self._director_lower: Optional[pd.Series] = None
        self._cast_lower: Optional[pd.Series] = None
        self._cf_valid_cf_indices: np.ndarray = np.array([], dtype=int)
        self._cf_valid_df_indices: np.ndarray = np.array([], dtype=int)
        self._rec_cache: Dict[Tuple[Any, ...], List[Dict[str, Any]]] = {}

        self.artifacts_dir = artifacts_dir
        self.is_loaded = False

        if artifacts_dir:
            self.load_artifacts(artifacts_dir)

    def load_artifacts(self, artifacts_dir: Optional[str] = None) -> bool:
        """Load unified movies dataset, TF-IDF representations, and MovieLens CF matrix."""
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        unified_csv = os.path.join(base_dir, "dataset", "unified_movies.csv")
        ratings_csv = os.path.join(base_dir, "dataset", "movielens_ratings.csv")

        # Fallback to ml/ directory if unified dataset not present
        if not os.path.isfile(unified_csv):
            unified_csv = os.path.join(base_dir, "ml", "movies_featured.csv")

        logger.info(f"Loading recommendation dataset from {unified_csv}...")
        self.movies_df = pd.read_csv(unified_csv)

        # Parse lists and URLs
        for col in ["genres", "cast", "keywords"]:
            if col in self.movies_df.columns:
                self.movies_df[col] = self.movies_df[col].apply(parse_list_field)
            else:
                self.movies_df[col] = [[] for _ in range(len(self.movies_df))]

        # Ensure poster and backdrop URLs
        if "poster_url" not in self.movies_df.columns or self.movies_df["poster_url"].isna().all():
            self.movies_df["poster_url"] = self.movies_df["poster_path"].apply(make_poster_url)
        else:
            self.movies_df["poster_url"] = self.movies_df["poster_url"].fillna(
                self.movies_df["poster_path"].apply(make_poster_url)
            )

        if "backdrop_url" not in self.movies_df.columns:
            self.movies_df["backdrop_url"] = self.movies_df["poster_path"].apply(make_backdrop_url)
        else:
            self.movies_df["backdrop_url"] = self.movies_df["backdrop_url"].fillna(
                self.movies_df["poster_path"].apply(make_backdrop_url)
            )

        # Ensure compatibility columns (vote_average, vote_count, popularity, original_language)
        if "vote_average" not in self.movies_df.columns:
            self.movies_df["vote_average"] = self.movies_df["imdb_rating"].fillna(7.0)
        if "vote_count" not in self.movies_df.columns:
            self.movies_df["vote_count"] = self.movies_df["imdb_votes"].fillna(0)
        if "popularity" not in self.movies_df.columns:
            self.movies_df["popularity"] = self.movies_df["tmdb_popularity"].fillna(10.0)
        if "original_language" not in self.movies_df.columns:
            enriched_path = os.path.join(base_dir, "ml", "movies_enriched.csv")
            if os.path.isfile(enriched_path):
                try:
                    df_e = pd.read_csv(enriched_path, usecols=["tmdb_id", "original_language"])
                    lang_map = dict(zip(df_e["tmdb_id"], df_e["original_language"]))
                    self.movies_df["original_language"] = self.movies_df["tmdb_id"].map(lang_map).fillna("en")
                except Exception:
                    self.movies_df["original_language"] = "en"
            else:
                self.movies_df["original_language"] = "en"

        # Build fast index lookups
        self.id_to_idx = {}
        self.imdb_id_to_idx = {}
        self.ml_id_to_idx = {}
        self.tmdb_id_to_idx = {}
        self.title_to_indices = {}

        for idx, row in self.movies_df.iterrows():
            rec_id = int(row.get("id", idx + 1))
            self.id_to_idx[rec_id] = idx

            if pd.notna(row.get("imdb_id")):
                self.imdb_id_to_idx[str(row["imdb_id"]).strip()] = idx

            if pd.notna(row.get("movielens_id")):
                self.ml_id_to_idx[int(row["movielens_id"])] = idx

            if pd.notna(row.get("tmdb_id")):
                self.tmdb_id_to_idx[int(row["tmdb_id"])] = idx

            t_clean = str(row.get("title", "")).strip().casefold()
            if t_clean:
                self.title_to_indices.setdefault(t_clean, []).append(idx)

        # 2. Build Content-Based TF-IDF Matrix
        logger.info("Building TF-IDF content representations for catalogue...")
        def make_tags(r):
            parts = []
            if pd.notna(r.get("title")):
                parts.append(str(r["title"]))
            if isinstance(r.get("genres"), list):
                parts.extend(r["genres"])
            if pd.notna(r.get("director")):
                parts.append(str(r["director"]))
            if isinstance(r.get("cast"), list):
                parts.extend(r["cast"][:5])
            if isinstance(r.get("keywords"), list):
                parts.extend(r["keywords"][:10])
            if pd.notna(r.get("overview")):
                parts.append(str(r["overview"]))
            return " ".join(parts).lower()

        tags_series = self.movies_df.apply(make_tags, axis=1)
        self.tfidf_vectorizer = TfidfVectorizer(max_features=25000, stop_words="english", ngram_range=(1, 2))
        self.tfidf_matrix = self.tfidf_vectorizer.fit_transform(tags_series)
        logger.info(f"Fitted TF-IDF matrix: {self.tfidf_matrix.shape}")

        # 3. Build Collaborative Filtering Item-User Matrix
        if os.path.isfile(ratings_csv):
            try:
                logger.info("Initializing Collaborative Filtering engine from MovieLens ratings...")
                df_ratings = pd.read_csv(ratings_csv)
                # Compute user mean-centered ratings
                df_ratings["user_mean"] = df_ratings.groupby("userId")["rating"].transform("mean")
                df_ratings["centered_rating"] = df_ratings["rating"] - df_ratings["user_mean"]

                user_ids = sorted(df_ratings["userId"].unique())
                movie_ids = sorted(df_ratings["movieId"].unique())
                u_map = {u: i for i, u in enumerate(user_ids)}
                self.cf_movie_id_to_idx = {m: i for i, m in enumerate(movie_ids)}
                self.cf_idx_to_movie_id = {i: m for i, m in enumerate(movie_ids)}

                row_idx = [self.cf_movie_id_to_idx[m] for m in df_ratings["movieId"]]
                col_idx = [u_map[u] for u in df_ratings["userId"]]
                data_vals = df_ratings["centered_rating"].values

                # Sparse Item x User Matrix
                self.cf_item_user_matrix = sp.csr_matrix(
                    (data_vals, (row_idx, col_idx)),
                    shape=(len(movie_ids), len(user_ids))
                )
                # Precompute fast index mapping from CF matrix rows to movies_df rows
                valid_cf = []
                valid_df = []
                for cf_idx, m_id in self.cf_idx_to_movie_id.items():
                    if m_id in self.ml_id_to_idx:
                        valid_cf.append(cf_idx)
                        valid_df.append(self.ml_id_to_idx[m_id])
                self._cf_valid_cf_indices = np.array(valid_cf, dtype=int)
                self._cf_valid_df_indices = np.array(valid_df, dtype=int)
                logger.info(f"Collaborative Filtering matrix initialized: {self.cf_item_user_matrix.shape}")
            except Exception as e:
                logger.warning(f"Could not initialize Collaborative Filtering matrix: {e}")

        # 4. Precompute vectorized structures and formatted records for O(1) lookup & low latency
        raw_records = self.movies_df.to_dict("records")
        self._formatted_records = [self._format_movie_dict(r) for r in raw_records]
        self._genre_sets = [set(rec["genres"]) for rec in self._formatted_records]
        self._genre_lower_sets = [{g.casefold() for g in rec["genres"]} for rec in self._formatted_records]
        self._all_genres = sorted({
            g for gs in self._genre_sets for g in gs
            if g and g != "(no genres listed)"
        })
        self._runtimes = pd.to_numeric(self.movies_df["runtime"], errors="coerce").to_numpy(dtype=float)
        ratings_raw = pd.to_numeric(self.movies_df["imdb_rating"], errors="coerce").fillna(5.0).to_numpy(dtype=float)
        self._ratings_norm = np.clip(ratings_raw, 0, 10) / 10.0
        pop_raw = pd.to_numeric(self.movies_df["imdb_votes"], errors="coerce").fillna(0).to_numpy(dtype=float)
        self._pop_boost = np.clip(np.log1p(pop_raw) / 15.0, 0, 1)

        # Precompute lowercase text series for fast vectorized search
        self._title_lower = self.movies_df["title"].fillna("").astype(str).str.casefold()
        self._overview_lower = self.movies_df["overview"].fillna("").astype(str).str.casefold()
        self._director_lower = self.movies_df["director"].fillna("").astype(str).str.casefold()
        self._cast_lower = pd.Series(
            [" | ".join(str(c).casefold() for c in rec["cast"]) for rec in self._formatted_records],
            index=self.movies_df.index
        )
        self._rec_cache.clear()

        self.is_loaded = True
        logger.info(f"CineMatch Engine fully initialized with {len(self.movies_df)} movies!")
        return True

    def resolve_movie_index(self, identifier: Any) -> Optional[int]:
        """Resolve identifier (tmdb_id, internal id, imdb_id, movielens_id, or title) to row index."""
        if not self.is_loaded:
            self.load_artifacts()

        if isinstance(identifier, int) or (isinstance(identifier, str) and str(identifier).isdigit()):
            id_val = int(identifier)
            # Prioritize tmdb_id first since frontend & REST routes identify movies by tmdb_id
            if id_val in self.tmdb_id_to_idx:
                return self.tmdb_id_to_idx[id_val]
            if id_val in self.id_to_idx:
                return self.id_to_idx[id_val]
            if id_val in self.ml_id_to_idx:
                return self.ml_id_to_idx[id_val]

        if isinstance(identifier, str):
            id_str = identifier.strip()
            if id_str in self.imdb_id_to_idx:
                return self.imdb_id_to_idx[id_str]
            matches = self.title_to_indices.get(id_str.casefold(), [])
            if matches:
                return matches[0]

        return None

    def get_movie_by_id(self, movie_id: Any) -> Optional[Dict[str, Any]]:
        """Retrieve full formatted movie record by any recognized ID."""
        idx = self.resolve_movie_index(movie_id)
        if idx is None:
            return None
        return dict(self._formatted_records[idx])

    def get_all_genres(self) -> List[str]:
        """Return precomputed sorted list of unique genres."""
        if not self.is_loaded:
            self.load_artifacts()
        return list(self._all_genres)

    def search_movies(
        self,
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
        """
        Multi-attribute catalogue search with debounced autocomplete support.
        Searches title, overview, director, cast, keywords, genre, and release year.
        """
        if not self.is_loaded:
            self.load_artifacts()

        df = self.movies_df

        mask = pd.Series(True, index=df.index)

        if query and query.strip():
            q = query.strip().casefold()
            title_match = self._title_lower.str.contains(q, regex=False)
            overview_match = self._overview_lower.str.contains(q, regex=False)
            director_match = self._director_lower.str.contains(q, regex=False)
            cast_match = self._cast_lower.str.contains(q, regex=False)
            mask = mask & (title_match | overview_match | director_match | cast_match)

        if genre and genre.strip():
            g = genre.strip().casefold()
            mask = mask & pd.Series([g in gs for gs in self._genre_lower_sets], index=df.index)

        if director and director.strip():
            d = director.strip().casefold()
            mask = mask & self._director_lower.str.contains(d, regex=False)

        if actor and actor.strip():
            a = actor.strip().casefold()
            mask = mask & self._cast_lower.str.contains(a, regex=False)

        if year:
            try:
                y_val = int(year)
                mask = mask & (df["release_year"] == y_val)
            except Exception:
                pass

        filtered = df[mask]

        # Sorting
        if sort_by == "popularity.desc":
            filtered = filtered.sort_values(by=["tmdb_popularity", "imdb_votes"], ascending=[False, False])
        elif sort_by == "rating.desc":
            filtered = filtered.sort_values(by=["imdb_rating", "imdb_votes"], ascending=[False, False])
        elif sort_by == "release_date.desc" or sort_by == "year.desc":
            filtered = filtered.sort_values(by="release_year", ascending=False)
        elif sort_by == "title.asc":
            filtered = filtered.sort_values(by="title", ascending=True)

        total_results = len(filtered)
        total_pages = max(1, (total_results + limit - 1) // limit)
        start_idx = (page - 1) * limit
        end_idx = start_idx + limit
        paged_positions = filtered.index[start_idx:end_idx]

        results = [dict(self._formatted_records[i]) for i in paged_positions]
        return {
            "total_results": total_results,
            "page": page,
            "total_pages": total_pages,
            "results": results,
        }

    def get_similar_movies(
        self,
        movie_identifier: Any,
        top_n: int = 10,
        include_explanation: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Hybrid content + collaborative similarity recommendation for a target movie.
        Excludes the target movie itself (including any duplicate catalogue entries).
        """
        if not self.is_loaded:
            self.load_artifacts()

        target_idx = self.resolve_movie_index(movie_identifier)
        if target_idx is None:
            return []

        source_movie = self._formatted_records[target_idx]
        source_genres = self._genre_sets[target_idx]
        source_tmdb_id = source_movie.get("tmdb_id")
        source_title = source_movie.get("title", "").strip().casefold()
        ml_id = source_movie.get("movielens_id")

        # 1. Content-based similarity via sparse TF-IDF dot product
        target_vec = self.tfidf_matrix[target_idx]
        content_sims = (target_vec * self.tfidf_matrix.T).toarray().flatten()

        # 2. Collaborative filtering item-item correlation if in MovieLens
        collab_sims = np.zeros(len(self._formatted_records))
        has_collab = False
        if self.cf_item_user_matrix is not None and ml_id is not None and int(ml_id) in self.cf_movie_id_to_idx:
            cf_row_idx = self.cf_movie_id_to_idx[int(ml_id)]
            cf_target_vec = self.cf_item_user_matrix[cf_row_idx]
            cf_scores = cosine_similarity(cf_target_vec, self.cf_item_user_matrix).flatten()

            if len(self._cf_valid_cf_indices) > 0:
                collab_sims[self._cf_valid_df_indices] = np.maximum(0.0, cf_scores[self._cf_valid_cf_indices])
            has_collab = True

        # Combine content and collaborative similarity
        if has_collab:
            combined_scores = 0.55 * content_sims + 0.45 * collab_sims
        else:
            combined_scores = content_sims

        # Select top candidates efficiently using argsort on descending scores
        top_pool = np.argsort(combined_scores)[::-1]
        results = []
        seen_tmdb_ids = set()
        if source_tmdb_id is not None:
            seen_tmdb_ids.add(source_tmdb_id)

        for i in top_pool:
            if i == target_idx:
                continue
            formatted = dict(self._formatted_records[i])
            cand_tmdb = formatted.get("tmdb_id")
            cand_title = formatted.get("title", "").strip().casefold()
            if (cand_tmdb is not None and cand_tmdb in seen_tmdb_ids) or (source_title and cand_title == source_title):
                continue
            if cand_tmdb is not None:
                seen_tmdb_ids.add(cand_tmdb)

            formatted["similarity_score"] = round(float(combined_scores[i]), 4)
            formatted["content_score"] = round(float(content_sims[i]), 4)
            formatted["collaborative_score"] = round(float(collab_sims[i]), 4)

            if include_explanation:
                cand_genres = self._genre_sets[i]
                jaccard = jaccard_similarity(source_genres, cand_genres)
                shared_genres = list(source_genres & cand_genres)

                reason = f"Shares themes and genre affinity with '{source_movie['title']}'."
                if collab_sims[i] > 0.2:
                    reason += " Frequently enjoyed together by movie enthusiasts."
                formatted["explanation"] = reason
                formatted["discrete_math_metrics"] = {
                    "cosine_similarity": round(float(combined_scores[i]), 4),
                    "genre_jaccard_similarity": round(jaccard, 4),
                    "shared_genres": shared_genres,
                }
            results.append(formatted)
            if len(results) >= top_n:
                break

        return results

    def build_user_profile(
        self,
        user_interactions: List[Dict[str, Any]]
    ) -> Dict[str, float]:
        """Compute user genre preference vector from ratings and interaction feedback."""
        if not self.is_loaded:
            self.load_artifacts()

        genre_scores: Dict[str, float] = {}

        for inter in user_interactions:
            action = str(inter.get("action", "")).strip().lower()
            movie_id = inter.get("movie_id") or inter.get("tmdb_id") or inter.get("id")
            idx = self.resolve_movie_index(movie_id) if movie_id is not None else None
            if idx is None and inter.get("title"):
                idx = self.resolve_movie_index(inter["title"])

            if idx is not None:
                genres = self._formatted_records[idx]["genres"]
            elif isinstance(inter.get("genres"), list):
                genres = inter["genres"]
            else:
                continue

            if not genres:
                continue

            weight = ACTION_WEIGHTS.get(action, 0.0)

            # Rating adjustment
            rating = inter.get("rating")
            if rating is not None:
                try:
                    r_val = float(rating)
                    if r_val >= 4.0:  # 4-5 stars
                        weight = max(weight, 1.0)
                    elif r_val <= 2.0:  # 1-2 stars
                        weight = min(weight, -1.0)
                except Exception:
                    pass

            for genre in genres:
                genre_scores[genre] = genre_scores.get(genre, 0.0) + weight

        return genre_scores

    def calculate_mood_score(self, genres: List[str], mood: Optional[str]) -> float:
        """Calculate mood match score based on genre set overlap."""
        if not mood or not str(mood).strip():
            return 0.0
        target = MOOD_GENRES.get(str(mood).strip().lower(), [])
        if not target or not genres:
            return 0.0
        matches = set(genres) & set(target)
        return len(matches) / len(set(target))

    def calculate_context_score(
        self,
        movie: Dict[str, Any],
        context: Optional[str],
        liked_indices: Optional[Set[int]] = None
    ) -> float:
        """Calculate situation context score (quick watch runtime, rewatch, family, etc.)."""
        if not context or not str(context).strip():
            return 0.0
        ctx = str(context).strip().lower()
        genres = movie.get("genres", [])

        if ctx in CONTEXT_GENRES:
            target = CONTEXT_GENRES[ctx]
            if not target or not genres:
                return 0.0
            matches = set(genres) & set(target)
            return len(matches) / len(set(target))

        if "quick watch" in ctx or ctx == "quick":
            runtime = movie.get("runtime")
            if runtime is not None and pd.notna(runtime):
                try:
                    return 1.0 if float(runtime) <= 100 else 0.0
                except Exception:
                    return 0.0
            return 0.0

        if "rewatch" in ctx:
            if not liked_indices:
                return 0.0
            idx = self.resolve_movie_index(movie.get("id"))
            return 1.0 if (idx is not None and idx in liked_indices) else 0.0

        return 0.0

    def get_personalized_recommendations(
        self,
        user_interactions: Optional[List[Dict[str, Any]]] = None,
        mood: Optional[str] = None,
        context: Optional[str] = None,
        favorite_genres: Optional[List[str]] = None,
        genre: Optional[str] = None,
        top_n: int = 12,
        exclude_liked: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Unified Hybrid Recommendation Engine (Content + Collaborative + Preferences + Mood/Context + Rating).
        """
        if not self.is_loaded:
            self.load_artifacts()

        user_interactions = user_interactions or []
        genre_filter = genre.strip().casefold() if genre and str(genre).strip() else None

        # Fast path cache for anonymous / cold-start requests
        if not user_interactions and not favorite_genres:
            cache_key = (
                str(mood).strip().lower() if mood else None,
                str(context).strip().lower() if context else None,
                genre_filter,
                top_n,
            )
            if cache_key in self._rec_cache:
                return [dict(item) for item in self._rec_cache[cache_key]]

        n_movies = len(self._formatted_records)

        liked_indices: Set[int] = set()
        rated_pairs: List[Tuple[int, float]] = []

        for inter in user_interactions:
            action = str(inter.get("action", "")).strip().lower()
            rating = inter.get("rating")
            movie_id = inter.get("movie_id") or inter.get("tmdb_id") or inter.get("id")
            idx = self.resolve_movie_index(movie_id) if movie_id is not None else None

            if idx is not None:
                if action == "like" or (rating is not None and float(rating) >= 3.5):
                    liked_indices.add(idx)
                if rating is not None:
                    try:
                        rated_pairs.append((idx, float(rating)))
                    except Exception:
                        pass

        # 1. Content Similarity Score
        if liked_indices:
            content_submatrix = self.tfidf_matrix[list(liked_indices)]
            content_scores = (content_submatrix * self.tfidf_matrix.T).max(axis=0).toarray().flatten()
        else:
            content_scores = np.zeros(n_movies)

        # 2. Collaborative Filtering Score (vectorized index mapping)
        collab_scores = np.zeros(n_movies)
        if self.cf_item_user_matrix is not None and rated_pairs:
            cf_rated = []
            for idx, r_val in rated_pairs:
                ml_id = self._formatted_records[idx].get("movielens_id")
                if ml_id is not None and int(ml_id) in self.cf_movie_id_to_idx:
                    cf_rated.append((self.cf_movie_id_to_idx[int(ml_id)], r_val - 3.0))

            if cf_rated:
                rated_indices = [p[0] for p in cf_rated]
                rated_weights = np.array([p[1] for p in cf_rated])
                sub_cf = self.cf_item_user_matrix[rated_indices]
                cf_sims = cosine_similarity(sub_cf, self.cf_item_user_matrix)
                weighted_cf = (cf_sims.T * rated_weights).sum(axis=1)

                if len(self._cf_valid_cf_indices) > 0:
                    collab_scores[self._cf_valid_df_indices] = np.maximum(0.0, weighted_cf[self._cf_valid_cf_indices])

        # Normalize collaborative scores
        c_max = collab_scores.max()
        if c_max > 0:
            collab_scores = collab_scores / c_max

        # 3. User Genre Preference Vector (vectorized over precomputed genre sets)
        user_profile = self.build_user_profile(user_interactions)
        if favorite_genres:
            for g in favorite_genres:
                user_profile[g] = user_profile.get(g, 0.0) + 1.5

        if user_profile:
            pref_raw = np.array([
                (sum(user_profile.get(g, 0.0) for g in gs) / len(gs)) if gs else 0.0
                for gs in self._genre_sets
            ], dtype=float)
            p_min, p_max = pref_raw.min(), pref_raw.max()
            if p_max > p_min:
                pref_normalized = (pref_raw - p_min) / (p_max - p_min)
            else:
                pref_normalized = np.full(n_movies, 0.5)
        else:
            pref_normalized = np.full(n_movies, 0.5)

        # 4. Mood and Context (vectorized over precomputed sets and runtimes)
        mood_key = str(mood).strip().lower() if mood and str(mood).strip() else ""
        mood_target = set(MOOD_GENRES.get(mood_key, []))
        if mood_target:
            denom = float(len(mood_target))
            mood_scores = np.array([len(gs & mood_target) / denom if gs else 0.0 for gs in self._genre_sets], dtype=float)
        else:
            mood_scores = np.zeros(n_movies, dtype=float)

        ctx_key = str(context).strip().lower() if context and str(context).strip() else ""
        if ctx_key in CONTEXT_GENRES:
            ctx_target = set(CONTEXT_GENRES[ctx_key])
            denom_c = float(len(ctx_target)) if ctx_target else 1.0
            context_scores = np.array([len(gs & ctx_target) / denom_c if gs else 0.0 for gs in self._genre_sets], dtype=float)
        elif "quick watch" in ctx_key or ctx_key == "quick":
            context_scores = np.where((~np.isnan(self._runtimes)) & (self._runtimes <= 100.0), 1.0, 0.0)
        elif "rewatch" in ctx_key and liked_indices:
            context_scores = np.zeros(n_movies, dtype=float)
            context_scores[list(liked_indices)] = 1.0
        else:
            context_scores = np.zeros(n_movies, dtype=float)

        # 5. Normalized Rating & Popularity Scores (precomputed arrays)
        ratings_normalized = self._ratings_norm
        pop_boost = self._pop_boost

        # 6. Combined Hybrid Final Score
        w = self.weights
        final_scores = (
            w["content_weight"] * content_scores
            + w["collaborative_weight"] * collab_scores
            + w["preference_weight"] * pref_normalized
            + w["mood_weight"] * mood_scores
            + w["context_weight"] * context_scores
            + w["rating_weight"] * ratings_normalized
            + 0.05 * pop_boost
        )

        # Filter exclusions & optional genre filter using boolean mask
        eligible_mask = np.ones(n_movies, dtype=bool)
        if exclude_liked and context != "rewatch" and liked_indices:
            eligible_mask[list(liked_indices)] = False
        if genre_filter:
            genre_mask = np.array([genre_filter in gs for gs in self._genre_lower_sets], dtype=bool)
            eligible_mask &= genre_mask

        candidate_indices = np.where(eligible_mask)[0]
        if len(candidate_indices) == 0:
            return []

        candidate_scores = final_scores[candidate_indices]
        k = min(top_n, len(candidate_indices))
        top_local = np.argsort(candidate_scores)[::-1][:k]
        ranked = candidate_indices[top_local]

        results = []
        top_pref_genres = sorted(user_profile.items(), key=lambda x: x[1], reverse=True)
        top_genre_names = [g for g, s in top_pref_genres if s > 0][:2]

        for i in ranked:
            movie_dict = dict(self._formatted_records[i])
            c_score = float(content_scores[i])
            cf_score = float(collab_scores[i])
            p_score = float(pref_normalized[i])
            m_score = float(mood_scores[i])
            ctx_score = float(context_scores[i])
            r_score = float(ratings_normalized[i])
            tot_score = float(final_scores[i])

            movie_dict["content_score"] = round(c_score, 4)
            movie_dict["collaborative_score"] = round(cf_score, 4)
            movie_dict["preference_score"] = round(p_score, 4)
            movie_dict["mood_score"] = round(m_score, 4)
            movie_dict["context_score"] = round(ctx_score, 4)
            movie_dict["rating_score"] = round(r_score, 4)
            movie_dict["final_score"] = round(tot_score, 4)

            # Dynamic explanation
            explanations = []
            if cf_score > 0.3:
                explanations.append("users with matching taste highly recommend this")
            if c_score > 0.35:
                explanations.append("shares high thematic similarity with your favorites")
            if top_genre_names:
                explanations.append(f"aligns with your interest in {', '.join(top_genre_names)}")
            if mood and m_score > 0:
                explanations.append(f"curated for your {mood} mood")
            if context and ctx_score > 0:
                explanations.append(f"perfect for {context} viewing")

            if explanations:
                movie_dict["explanation"] = f"Recommended because this movie {'; '.join(explanations)}."
            else:
                movie_dict["explanation"] = f"Highly rated discovery based on consensus ({movie_dict.get('imdb_rating') or movie_dict.get('vote_average')}/10 IMDb rating)."

            results.append(movie_dict)

        if not user_interactions and not favorite_genres:
            self._rec_cache[cache_key] = [dict(item) for item in results]

        return results

    def _format_movie_dict(self, row: Dict[str, Any]) -> Dict[str, Any]:
        """Sanitize and format movie record for strict RFC-8259 JSON serialization (no NaN/Inf)."""
        def clean_str(val: Any) -> Optional[str]:
            if val is None or pd.isna(val):
                return None
            s = str(val).strip()
            return None if (not s or s.lower() in ("nan", "none", "null")) else s

        def safe_float(val: Any, default: Optional[float] = None) -> Optional[float]:
            if val is None or pd.isna(val):
                return default
            try:
                f = float(val)
                return default if (math.isnan(f) or math.isinf(f)) else f
            except Exception:
                return default

        def safe_int(val: Any, default: Optional[int] = None) -> Optional[int]:
            f = safe_float(val, None)
            if f is None:
                return default
            try:
                return int(round(f))
            except Exception:
                return default

        rec_id = safe_int(row.get("id"), 0) or 0
        tmdb_id = safe_int(row.get("tmdb_id"), rec_id) or rec_id
        movielens_id = safe_int(row.get("movielens_id"), None)
        imdb_id = clean_str(row.get("imdb_id"))

        poster_path = clean_str(row.get("poster_path"))
        poster_url = clean_str(row.get("poster_url")) or make_poster_url(poster_path)
        backdrop_url = clean_str(row.get("backdrop_url")) or make_backdrop_url(poster_path)

        genres = row.get("genres", [])
        if isinstance(genres, str):
            genres = parse_list_field(genres)
        elif not isinstance(genres, list):
            genres = []

        cast = row.get("cast", [])
        if isinstance(cast, str):
            cast = parse_list_field(cast)
        elif not isinstance(cast, list):
            cast = []

        keywords = row.get("keywords", [])
        if isinstance(keywords, str):
            keywords = parse_list_field(keywords)
        elif not isinstance(keywords, list):
            keywords = []

        imdb_rating = safe_float(row.get("imdb_rating"), None)
        imdb_votes = safe_int(row.get("imdb_votes"), 0) or 0
        vote_avg = imdb_rating if imdb_rating is not None else (safe_float(row.get("vote_average"), 0.0) or 0.0)
        popularity = safe_float(row.get("tmdb_popularity"), 0.0) or 0.0

        release_year = safe_int(row.get("release_year"), None)
        runtime = safe_int(row.get("runtime"), None)

        title = clean_str(row.get("title")) or "Untitled"
        original_title = clean_str(row.get("original_title")) or title
        release_date = clean_str(row.get("release_date")) or (f"{release_year}-01-01" if release_year else None)

        return {
            "id": rec_id,
            "imdb_id": imdb_id,
            "movielens_id": movielens_id,
            "tmdb_id": tmdb_id,
            "title": title,
            "original_title": original_title,
            "release_year": release_year,
            "release_date": release_date,
            "runtime": runtime,
            "overview": clean_str(row.get("overview")) or "",
            "genres": genres,
            "imdb_rating": round(imdb_rating, 1) if imdb_rating is not None else None,
            "imdb_votes": imdb_votes,
            "vote_average": round(vote_avg, 1),
            "vote_count": imdb_votes,
            "popularity": round(popularity, 2),
            "poster_path": poster_path,
            "poster_url": poster_url,
            "backdrop_url": backdrop_url,
            "director": clean_str(row.get("director")),
            "cast": cast[:15],
            "keywords": keywords[:20],
            "trailer_url": clean_str(row.get("trailer_url")),
        }


# Global engine singleton
_global_engine: Optional[RecommendationEngine] = None


def get_engine() -> RecommendationEngine:
    """Retrieve or initialize the global recommendation engine instance."""
    global _global_engine
    if _global_engine is None:
        _global_engine = RecommendationEngine()
        _global_engine.load_artifacts()
    return _global_engine
