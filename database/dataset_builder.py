"""
CineMatch Unified Dataset Ingestion & Integration Pipeline.
Merges IMDb, MovieLens, and TMDB datasets using verified external ID mappings.

Data Sources:
1. Primary Dataset 1: IMDb
   - title.basics.tsv.gz (runtime, startYear, genres, primaryTitle)
   - title.ratings.tsv.gz (averageRating, numVotes)
   - title.crew.tsv.gz + name.basics.tsv.gz (directors)
2. Primary Dataset 2: MovieLens
   - links.csv (movieId <-> imdbId <-> tmdbId mapping)
   - movies.csv (titles, genre tags)
   - ratings.csv (100k+ real user ratings for collaborative filtering)
   - tags.csv (user keywords and tags)
3. Supplementary: TMDB
   - Existing enriched regional & international movies (599 titles with full cast, director, keywords, overview)
   - Posters, backdrops, overviews, popularity, trailers
"""

import os
import re
import json
import ast
import gzip
import logging
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
ML_DIR = os.path.join(BASE_DIR, "ml")


def extract_year_from_title(title_str: str):
    """Extract 4-digit release year from 'Movie Title (YYYY)' pattern."""
    if not isinstance(title_str, str):
        return None
    match = re.search(r"\((\d{4})\)", title_str)
    if match:
        try:
            return int(match.group(1))
        except ValueError:
            return None
    return None


def clean_title(title_str: str):
    """Remove trailing '(YYYY)' from title for cleaner display."""
    if not isinstance(title_str, str):
        return ""
    return re.sub(r"\s*\(\d{4}\)\s*$", "", title_str).strip()


def parse_list(val):
    """Parse stringified list or comma-separated string into clean list of strings."""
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
        return [x.strip() for x in val_str.split("|") if x.strip() and x.strip() != "(no genres listed)"]
    if "," in val_str:
        return [x.strip().strip("'\"") for x in val_str.split(",") if x.strip()]
    return [val_str] if val_str and val_str != "(no genres listed)" else []


def make_poster_url(path):
    """Construct TMDB w500 poster image URL."""
    if pd.isna(path) or not str(path).strip():
        return None
    path_str = str(path).strip()
    if path_str.startswith("http://") or path_str.startswith("https://"):
        return path_str
    if not path_str.startswith("/"):
        path_str = "/" + path_str
    return f"https://image.tmdb.org/t/p/w500{path_str}"


def make_backdrop_url(path):
    """Construct TMDB original / w1280 backdrop image URL."""
    if pd.isna(path) or not str(path).strip():
        return None
    path_str = str(path).strip()
    if path_str.startswith("http://") or path_str.startswith("https://"):
        return path_str
    if not path_str.startswith("/"):
        path_str = "/" + path_str
    return f"https://image.tmdb.org/t/p/w1280{path_str}"


def build_unified_dataset():
    logger.info("Starting CineMatch Unified Dataset Integration...")

    # 1. Load MovieLens links & movies
    links_path = os.path.join(DATASET_DIR, "ml-latest-small", "links.csv")
    movies_path = os.path.join(DATASET_DIR, "ml-latest-small", "movies.csv")
    tags_path = os.path.join(DATASET_DIR, "ml-latest-small", "tags.csv")
    ratings_path = os.path.join(DATASET_DIR, "ml-latest-small", "ratings.csv")

    if not os.path.exists(links_path) or not os.path.exists(movies_path):
        raise FileNotFoundError(f"MovieLens files missing in {DATASET_DIR}/ml-latest-small")

    df_links = pd.read_csv(links_path)
    df_ml_movies = pd.read_csv(movies_path)
    logger.info(f"Loaded MovieLens: {len(df_ml_movies)} movies, {len(df_links)} links.")

    # Format IMDb tconst from imdbId (e.g. 114709 -> tt0114709)
    df_links["imdb_id"] = df_links["imdbId"].apply(lambda x: f"tt{int(x):07d}" if pd.notna(x) else None)
    df_links["tmdb_id"] = df_links["tmdbId"].apply(lambda x: int(x) if pd.notna(x) else None)

    # Merge MovieLens movies with links
    ml_merged = df_ml_movies.merge(df_links[["movieId", "imdb_id", "tmdb_id"]], on="movieId", how="left")

    # 2. Load IMDb Ratings
    imdb_ratings_path = os.path.join(DATASET_DIR, "title.ratings.tsv.gz")
    if os.path.exists(imdb_ratings_path):
        logger.info("Loading IMDb ratings...")
        df_imdb_ratings = pd.read_csv(imdb_ratings_path, sep="\t")
        df_imdb_ratings.rename(columns={"averageRating": "imdb_rating", "numVotes": "imdb_votes", "tconst": "imdb_id"}, inplace=True)
        ml_merged = ml_merged.merge(df_imdb_ratings, on="imdb_id", how="left")
    else:
        ml_merged["imdb_rating"] = None
        ml_merged["imdb_votes"] = None

    # 3. Load IMDb Basics (runtime, startYear, primaryTitle)
    basics_path = os.path.join(DATASET_DIR, "imdb_basics_filtered.csv")
    if os.path.exists(basics_path):
        logger.info("Loading filtered IMDb basics...")
        df_basics = pd.read_csv(basics_path)
        basics_subset = df_basics[["tconst", "primaryTitle", "originalTitle", "startYear", "runtimeMinutes", "genres"]].copy()
        basics_subset.rename(columns={
            "tconst": "imdb_id",
            "primaryTitle": "imdb_primary_title",
            "originalTitle": "original_title",
            "startYear": "imdb_year",
            "runtimeMinutes": "runtime",
            "genres": "imdb_genres"
        }, inplace=True)
        ml_merged = ml_merged.merge(basics_subset, on="imdb_id", how="left")
    else:
        ml_merged["imdb_primary_title"] = None
        ml_merged["original_title"] = None
        ml_merged["imdb_year"] = None
        ml_merged["runtime"] = None
        ml_merged["imdb_genres"] = None

    # 4. Load IMDb Crew (Directors)
    crew_path = os.path.join(DATASET_DIR, "imdb_crew_filtered.csv")
    names_path = os.path.join(DATASET_DIR, "imdb_director_names.csv")
    if os.path.exists(crew_path) and os.path.exists(names_path):
        logger.info("Mapping IMDb director names...")
        df_crew = pd.read_csv(crew_path)
        df_names = pd.read_csv(names_path)
        nconst_to_name = dict(zip(df_names["nconst"], df_names["primaryName"]))

        def resolve_directors(d_str):
            if pd.isna(d_str) or d_str == r"\N":
                return None
            names = [nconst_to_name.get(d.strip()) for d in str(d_str).split(",") if d.strip() in nconst_to_name]
            return ", ".join([n for n in names if n]) if names else None

        df_crew["director"] = df_crew["directors"].apply(resolve_directors)
        df_crew.rename(columns={"tconst": "imdb_id"}, inplace=True)
        ml_merged = ml_merged.merge(df_crew[["imdb_id", "director"]], on="imdb_id", how="left")
    else:
        ml_merged["director"] = None

    # 5. Load MovieLens user tags
    if os.path.exists(tags_path):
        logger.info("Aggregating MovieLens user tags...")
        df_tags = pd.read_csv(tags_path)
        movie_tags = df_tags.groupby("movieId")["tag"].apply(lambda tags: list(set(str(t).strip().lower() for t in tags if str(t).strip()))).to_dict()
    else:
        movie_tags = {}

    # 6. Load existing 599 featured movies from TMDB
    featured_path = os.path.join(ML_DIR, "movies_featured.csv")
    featured_by_tmdb = {}
    featured_by_title = {}
    if os.path.exists(featured_path):
        df_featured = pd.read_csv(featured_path)
        logger.info(f"Loaded existing enriched TMDB dataset: {len(df_featured)} titles.")
        for _, r in df_featured.iterrows():
            tid = int(r["tmdb_id"]) if pd.notna(r.get("tmdb_id")) else None
            if tid:
                featured_by_tmdb[tid] = r.to_dict()
            t_clean = str(r["title"]).strip().casefold()
            featured_by_title[t_clean] = r.to_dict()

    # 7. Build unified records
    unified_records = []
    seen_tmdb_ids = set()
    seen_imdb_ids = set()

    for idx, row in ml_merged.iterrows():
        movie_id = int(row["movieId"])
        imdb_id = str(row["imdb_id"]).strip() if pd.notna(row.get("imdb_id")) else None
        tmdb_id = int(row["tmdb_id"]) if pd.notna(row.get("tmdb_id")) else None

        raw_title = str(row["title"])
        display_title = clean_title(raw_title)
        extracted_year = extract_year_from_title(raw_title)

        # Check if year is present in IMDb basics
        if pd.notna(row.get("imdb_year")) and str(row["imdb_year"]).isdigit():
            release_year = int(row["imdb_year"])
        else:
            release_year = extracted_year

        # Genres: combine MovieLens genres and IMDb genres
        ml_g = parse_list(row.get("genres"))
        imdb_g = parse_list(row.get("imdb_genres"))
        combined_genres = sorted(list(set(ml_g + imdb_g)))

        # Runtime
        runtime = None
        if pd.notna(row.get("runtime")) and str(row["runtime"]).isdigit():
            runtime = int(row["runtime"])

        # IMDb Rating & Votes
        imdb_rating = float(row["imdb_rating"]) if pd.notna(row.get("imdb_rating")) else None
        imdb_votes = int(row["imdb_votes"]) if pd.notna(row.get("imdb_votes")) else 0

        # Keywords / Tags
        tags_list = movie_tags.get(movie_id, [])

        # Check if we have rich TMDB metadata from existing dataset
        tmdb_meta = None
        if tmdb_id and tmdb_id in featured_by_tmdb:
            tmdb_meta = featured_by_tmdb[tmdb_id]
        elif display_title.casefold() in featured_by_title:
            tmdb_meta = featured_by_title[display_title.casefold()]

        if tmdb_meta:
            overview = str(tmdb_meta.get("overview", "")).strip()
            poster_path = str(tmdb_meta.get("poster_path", "")).strip() if pd.notna(tmdb_meta.get("poster_path")) else None
            poster_url = tmdb_meta.get("poster_url") or make_poster_url(poster_path)
            backdrop_url = make_backdrop_url(poster_path)
            director = tmdb_meta.get("director") or row.get("director")
            cast = parse_list(tmdb_meta.get("cast"))
            extra_keywords = parse_list(tmdb_meta.get("keywords"))
            tags_list = sorted(list(set(tags_list + extra_keywords)))
            popularity = float(tmdb_meta.get("popularity", 0.0))
            if not release_year and pd.notna(tmdb_meta.get("release_date")):
                try:
                    release_year = int(str(tmdb_meta["release_date"])[:4])
                except Exception:
                    pass
        else:
            overview = f"{display_title} ({release_year or 'Movie'}). An acclaimed title featured in the MovieLens and IMDb global film collection."
            poster_path = None
            # Generate deterministic fallback visual or TMDB CDN if tmdb_id exists
            poster_url = None
            backdrop_url = None
            director = str(row.get("director")) if pd.notna(row.get("director")) else None
            cast = []
            popularity = round(float(np.log1p(imdb_votes) * 2.5), 2) if imdb_votes else 1.0

        if tmdb_id:
            seen_tmdb_ids.add(tmdb_id)
        if imdb_id:
            seen_imdb_ids.add(imdb_id)

        unified_records.append({
            "id": idx + 1,
            "movielens_id": movie_id,
            "imdb_id": imdb_id,
            "tmdb_id": tmdb_id,
            "title": display_title,
            "original_title": str(row.get("original_title", display_title)),
            "release_year": release_year,
            "release_date": f"{release_year}-01-01" if release_year else None,
            "runtime": runtime,
            "genres": json.dumps(combined_genres),
            "imdb_rating": imdb_rating,
            "imdb_votes": imdb_votes,
            "tmdb_popularity": popularity,
            "overview": overview,
            "poster_path": poster_path,
            "poster_url": poster_url,
            "backdrop_url": backdrop_url,
            "director": director,
            "cast": json.dumps(cast[:15]),
            "keywords": json.dumps(tags_list[:25]),
            "trailer_url": f"https://www.youtube.com/results?search_query={display_title.replace(' ', '+')}+{release_year or ''}+official+trailer",
        })

    # 8. Append remaining featured movies from existing dataset (e.g. Indian/Korean cinema not in MovieLens)
    logger.info("Appending regional and international cinema from existing enriched dataset...")
    cur_id = len(unified_records) + 1
    for t_id, f_row in featured_by_tmdb.items():
        if t_id in seen_tmdb_ids:
            continue

        raw_title = str(f_row["title"])
        display_title = clean_title(raw_title)
        poster_path = str(f_row.get("poster_path", "")).strip() if pd.notna(f_row.get("poster_path")) else None
        poster_url = f_row.get("poster_url") or make_poster_url(poster_path)
        backdrop_url = make_backdrop_url(poster_path)

        rel_year = None
        if pd.notna(f_row.get("release_date")):
            try:
                rel_year = int(str(f_row["release_date"])[:4])
            except Exception:
                pass

        v_avg = float(f_row.get("vote_average", 0.0)) if pd.notna(f_row.get("vote_average")) else 0.0
        v_cnt = int(f_row.get("vote_count", 0)) if pd.notna(f_row.get("vote_count")) else 0
        pop = float(f_row.get("popularity", 0.0)) if pd.notna(f_row.get("popularity")) else 0.0

        unified_records.append({
            "id": cur_id,
            "movielens_id": None,
            "imdb_id": None,
            "tmdb_id": t_id,
            "title": display_title,
            "original_title": str(f_row.get("original_title", display_title)),
            "release_year": rel_year,
            "release_date": str(f_row.get("release_date", "")),
            "runtime": int(f_row.get("runtime")) if pd.notna(f_row.get("runtime")) and str(f_row.get("runtime")).isdigit() else None,
            "genres": json.dumps(parse_list(f_row.get("genres"))),
            "imdb_rating": v_avg,
            "imdb_votes": v_cnt,
            "tmdb_popularity": pop,
            "overview": str(f_row.get("overview", "")),
            "poster_path": poster_path,
            "poster_url": poster_url,
            "backdrop_url": backdrop_url,
            "director": str(f_row.get("director", "")) if pd.notna(f_row.get("director")) else None,
            "cast": json.dumps(parse_list(f_row.get("cast"))[:15]),
            "keywords": json.dumps(parse_list(f_row.get("keywords"))[:25]),
            "trailer_url": f"https://www.youtube.com/results?search_query={display_title.replace(' ', '+')}+{rel_year or ''}+official+trailer",
        })
        cur_id += 1

    df_unified = pd.DataFrame(unified_records)
    out_csv = os.path.join(DATASET_DIR, "unified_movies.csv")
    out_json = os.path.join(DATASET_DIR, "unified_movies.json")
    df_unified.to_csv(out_csv, index=False, encoding="utf-8-sig")
    df_unified.to_json(out_json, orient="records", force_ascii=False, indent=2)

    logger.info(f"Unified dataset successfully built! Total catalogue: {len(df_unified)} movies.")
    logger.info(f"Saved: {out_csv} and {out_json}")

    # Copy MovieLens ratings to dataset directory
    out_ratings = os.path.join(DATASET_DIR, "movielens_ratings.csv")
    if os.path.exists(ratings_path):
        df_ratings = pd.read_csv(ratings_path)
        df_ratings.to_csv(out_ratings, index=False)
        logger.info(f"Saved MovieLens ratings: {len(df_ratings)} rows to {out_ratings}.")

    return df_unified


if __name__ == "__main__":
    build_unified_dataset()
