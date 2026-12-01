# API Documentation — CineMatch

- **Live Production Base URL:** `https://cinematch-backend-7vwz.onrender.com/api`
- **Local Development Base URL:** `http://127.0.0.1:5000/api`
- **Live Web Application:** [https://cinematch-backend-7vwz.onrender.com/](https://cinematch-backend-7vwz.onrender.com/)

All responses are formatted in strict RFC-8259 JSON with gzip compression support and standard HTTP status codes.

---

## 1. Authentication Endpoints

### POST `/api/auth/register`
Create a new user account. Plaintext passwords are automatically hashed with Werkzeug scrypt/pbkdf2 before persisting.

**Request Body:**
```json
{
  "name": "Alex Mercer",
  "email": "alex@example.com",
  "password": "SecurePassword123!"
}
```

**Response (201 Created):**
```json
{
  "message": "User registered successfully.",
  "access_token": "eyJhbGciOi...",
  "user": {
    "id": 1,
    "name": "Alex Mercer",
    "email": "alex@example.com",
    "created_at": "2026-10-29T14:00:00"
  }
}
```

### POST `/api/auth/login`
Authenticate with credentials and obtain a JSON Web Token (JWT).

**Request Body:**
```json
{
  "email": "alex@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**
```json
{
  "message": "Login successful.",
  "access_token": "eyJhbGciOi...",
  "user": {
    "id": 1,
    "name": "Alex Mercer",
    "email": "alex@example.com"
  }
}
```

### GET `/api/auth/me`
Retrieve authenticated user profile.
*Requires Header:* `Authorization: Bearer <token>`

---

## 2. Movies Endpoints

### GET `/api/movies`
Search, filter, and paginate through the 10,289-movie unified IMDb × MovieLens × TMDB catalog.

**Query Parameters:**
- `q`: Search query string (title, overview, director, cast)
- `genre`: Filter by genre name (e.g. `Action`, `Sci-Fi`)
- `director`: Filter by director name
- `actor`: Filter by actor name
- `year`: Filter by release year
- `language`: Filter by language code (e.g. `hi`, `ko`, `en`)
- `sort_by`: `popularity.desc` (default), `rating.desc`, `release_date.desc`, `title.asc`
- `page`: Page index (default: `1`)
- `limit`: Items per page (default: `20`, max `50`)

### GET `/api/movies/categories`
Curated discovery feeds (11 rails) for the CineMatch homepage (in-memory cached for sub-second responses).

### GET `/api/movies/genres`
Sorted list of all 28 unique genres across the catalog.

### GET `/api/movies/autocomplete?q=<query>&limit=8`
Prefix-prioritized search-as-you-type autocomplete suggestions.

### GET `/api/movies/<tmdb_id>`
Full metadata details for a specific movie (resolves `tmdb_id` first, then internal `id`, `movielens_id`, or `imdb_id`).
*Optional Header:* `Authorization: Bearer <token>` (enriches response with user's like/rating/watchlist state).

### GET `/api/movies/<tmdb_id>/similar`
Hybrid content + collaborative similar movies calculated via cosine similarity over 25,000 TF-IDF features and MovieLens item-item correlations. Excludes source movie (including duplicates). Includes Discrete Mathematics Jaccard similarity metrics on shared genres.

---

## 3. Recommendation Endpoints

### GET `/api/recommendations`
Personalized recommendations based on the user's interaction history, preferences, and optional genre filter.

**Query Parameters:**
- `limit`: Number of results (`1..50`, default `16`)
- `genre`: Optional genre filter (e.g. `Comedy`, `Horror`)
- `mood`: Optional mood filter
- `context`: Optional context filter

**Scoring Baseline Formula:**
$$\text{Final Score} = 0.30 \cdot \text{ContentSim} + 0.25 \cdot \text{CollabSim} + 0.20 \cdot \text{UserPref} + 0.10 \cdot \text{MoodMatch} + 0.05 \cdot \text{ContextMatch} + 0.10 \cdot \text{RatingNorm} + 0.05 \cdot \text{PopBoost}$$

*Optional Header:* `Authorization: Bearer <token>` (returns personalized user ranking if logged in, or algorithmic cold-start consensus if unauthenticated).

### GET `/api/recommendations/dashboard`
Personalized 6-rail dashboard (`recommended_for_you`, `because_you_watched`, `based_on_taste`, `trending_in_genres`, `continue_exploring`, `top_genres`).
*Requires Header:* `Authorization: Bearer <token>`

### POST `/api/recommendations/mood` and `/api/recommendations/mood-context`
Generate situation- and emotion-aligned recommendations.

**Request Body:**
```json
{
  "mood": "thrilling",
  "context": "weekend",
  "limit": 16
}
```

**Supported Moods:** `happy`, `romantic`, `thrilling`, `emotional`, `funny`, `relaxed`, `adventurous`, `thought-provoking`, `spooky`, `inspired`.  
**Supported Contexts:** `solo`, `date-night`, `family`, `friends`, `weekend`, `quick watch` (runtime $\le 100$ min), `late-night`, `rewatch` (user's liked movies).

### GET `/api/recommendations/discrete-math`
Detailed breakdown of Set Theory, Binary Relations, Bipartite Graph, and Metric Space vectors used in the system.

### GET `/api/analytics`
Aggregated catalog, genre distribution, rating buckets, release era distribution, and Discrete Mathematics metrics (cached).

---

## 5. Contact Us Email Delivery Endpoints

### GET `/api/contact/status`
Reports whether backend email delivery (`RESEND_API_KEY` or `SMTP_*`) is configured and the recipient count (`4`).

### POST `/api/contact`
Validates the Contact Us form and delivers an email to all four CineMatch developers (`Reply-To` set to sender's email).

**Request Body:**
```json
{
  "name": "Alex Mercer",
  "email": "alex@example.com",
  "subject": "Recommendation Feedback",
  "message": "Really enjoyed the hybrid similarity scores!"
}
```

---

## 4. User Interaction & Watchlist Endpoints

### POST `/api/interactions`
Record user feedback.
*Requires Header:* `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "tmdb_id": 969681,
  "action": "like"
}
```
*Allowed actions:* `like`, `dislike`, `skip`, `watched`.

### POST `/api/ratings`
Add or update rating for a movie (1.0 to 10.0 scale).
*Requires Header:* `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "tmdb_id": 969681,
  "rating": 9.0
}
```

### GET `/api/watchlist`
Fetch user's saved watchlist.
*Requires Header:* `Authorization: Bearer <token>`

### POST `/api/watchlist`
Add movie to user's watchlist. Idempotent: rejects duplicates.
*Requires Header:* `Authorization: Bearer <token>`

### DELETE `/api/watchlist/<tmdb_id>`
Remove movie from user's watchlist.
*Requires Header:* `Authorization: Bearer <token>`

### GET `/api/profile/stats`
Retrieve real database-calculated statistics: liked count, watched count, ratings given, average rating, watchlist count, and inferred genre preference vector.
*Requires Header:* `Authorization: Bearer <token>`
