# API Documentation — CineDiscovery

Base URL: `http://127.0.0.1:5000/api`

All responses are formatted in JSON with standard HTTP status codes.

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
Search, filter, and paginate through the 599-movie catalog.

**Query Parameters:**
- `q`: Search query string (title, overview, director)
- `genre`: Filter by genre name (e.g. `Action`, `Sci-Fi`)
- `language`: Filter by language code (e.g. `hi`, `ko`, `en`)
- `sort_by`: `popularity.desc` (default), `rating.desc`, `release_date.desc`, `title.asc`
- `page`: Page index (default: `1`)
- `limit`: Items per page (default: `20`)

### GET `/api/movies/categories`
Curated discovery feeds for the Netflix-style homepage.

**Response (200 OK):**
```json
{
  "trending": [...],
  "top_rated": [...],
  "indian_cinema": [...],
  "korean_cinema": [...],
  "international_cinema": [...]
}
```

### GET `/api/movies/<tmdb_id>`
Full metadata details for a specific movie.
*Optional Header:* `Authorization: Bearer <token>` (enriches response with user's like/rating/watchlist state).

### GET `/api/movies/<tmdb_id>/similar`
Content-based similar movies calculated via cosine similarity over 10,000 TF-IDF features. Excludes source movie. Includes Discrete Mathematics Jaccard similarity metrics on shared genres.

---

## 3. Recommendation Endpoints

### GET `/api/recommendations`
Personalized recommendations based on the user's interaction history in MySQL.

**Scoring Baseline Formula:**
$$\text{Final Score} = 0.40 \cdot \text{ContentSim} + 0.25 \cdot \text{UserPref} + 0.15 \cdot \text{MoodMatch} + 0.10 \cdot \text{ContextMatch} + 0.10 \cdot \text{RatingNorm}$$

*Optional Header:* `Authorization: Bearer <token>` (returns personalized user ranking if logged in, or algorithmic cold-start consensus if unauthenticated).

### POST `/api/recommendations/mood`
Generate situation- and emotion-aligned recommendations.

**Request Body:**
```json
{
  "mood": "happy",
  "context": "weekend",
  "limit": 12
}
```

**Supported Moods:** `happy`, `romantic`, `thrilling`, `emotional`, `thought-provoking`, `funny`.
**Supported Contexts:** `solo`, `family`, `weekend`, `quick watch` (runtime $\le 100$ min), `late-night`, `rewatch` (user's liked movies).

### GET `/api/recommendations/discrete-math`
Detailed breakdown of Set Theory, Binary Relations, Bipartite Graph, and Metric Space vectors used in the system.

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
