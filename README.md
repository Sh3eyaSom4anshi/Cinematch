# CineMatch — Intelligent Movie Discovery & Recommendation Platform

> **An intelligent movie discovery and recommendation platform combining Machine Learning, user interaction history, and Discrete Mathematics to deliver personalized cinematic recommendations.**

🌐 **Live Application:** [https://cinematch-backend-7vwz.onrender.com/](https://cinematch-backend-7vwz.onrender.com/)  
🩺 **API Health Check:** [https://cinematch-backend-7vwz.onrender.com/api/health](https://cinematch-backend-7vwz.onrender.com/api/health)  
📦 **GitHub Repository:** [https://github.com/Sh3eyaSom4anshi/Cinematch](https://github.com/Sh3eyaSom4anshi/Cinematch)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=flat-square&logo=render&logoColor=black)](https://cinematch-backend-7vwz.onrender.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.0+-000000?style=flat-square&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.3+-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)

---

## 📌 Project Overview

**CineMatch** is a full-stack, machine learning-driven movie recommendation and discovery system inspired by Netflix and IMDb. Unlike traditional static catalog browsers, CineMatch analyzes multi-dimensional user preferences, watchlists, ratings, emotional vibes, and viewing contexts to generate real-time personalized recommendations.

The platform unifies 10,289 titles from **IMDb**, **MovieLens**, and **The Movie Database (TMDB)**, backed by a hybrid recommendation engine that integrates:
- **High-Dimensional Content-Based Filtering** via 25,000-dimensional sparse TF-IDF n-gram vectors.
- **Collaborative Filtering** leveraging 100,000+ real MovieLens user interaction pairs.
- **Discrete Mathematical Modeling** using Jaccard Set Similarity, Binary Relations, and Bipartite Graph Theory.

---

## 🚀 Key Features

- **Personalized Movie Dashboard**: Dynamic, real-time recommendation rows tailored to individual viewing histories and implicit/explicit preference vectors.
- **Content-Based Filtering**: High-dimensional TF-IDF vector space computing cosine distance across genres, directors, cast, plot overviews, and keyword tags.
- **Collaborative Filtering**: Bipartite graph analysis and centered rating matrices utilizing MovieLens user benchmarks.
- **Mood & Context Engine**: Contextual recommendations factoring in emotional mood (*Happy*, *Romantic*, *Thrilling*, *Emotional*, *Thought-Provoking*, *Funny*, *Spooky*, *Inspired*) and viewing context (*Solo*, *Date Night*, *Family*, *Friends*, *Weekend*, *Late-Night*, *Quick Watch*, *Rewatch*).
- **Unified Movie Search**: Fast debounced search-as-you-type autocomplete across 10,289 titles, actors, directors, and genres.
- **Fallback Poster Engine**: Adaptive streaming-tier fallback displaying CineMatch cinematic placeholder branding whenever external TMDB imagery is missing or blocked.
- **About Us & Academic Insights**: Built-in visualizers for Jaccard Set Theory, Binary Relations, Bipartite Graphs, Metric Spaces, and catalog distributions on `/about`.
- **Contact Us Email Delivery**: Server-side email delivery via Resend API or SMTP (`POST /api/contact`) with `Reply-To` routing to all four developers.
- **User Watchlists & Ratings**: Authentication via JWT, saved watchlists, custom rating history, and interactive taste dashboards.

---

## 🏛 System Architecture (Unified Single-URL Deployment)

```text
┌────────────────────────────────────────────────────────────────────────┐
│               CineMatch Unified Single-URL Architecture                │
│            https://cinematch-backend-7vwz.onrender.com/                │
└────────────────────────────────────────────────────────────────────────┘

  [ Client Browser: React 19 + Vite (Code-Split SPA) ]
         │
         ▼  (Same-Origin Relative /api + Gzip Compression + JWT Bearer)
  [ Unified Server: Python Flask + Gunicorn ]
         │
    ┌────┴─────────────────────────┬──────────────────────────────┐
    ▼                              ▼                              ▼
[ SPA Static Assets ]     [ REST APIs & Auth ]          [ Hybrid ML Engine ]
• frontend/dist/          • /api/movies, /api/contact   • Content + Collaborative
• SPA Fallback Routing    • /api/recommendations/*      • Sparse TF-IDF (25k dim)
• Cache & Gzip Headers    • MySQL / PostgreSQL / SQLite • MovieLens Matrix (9724x610)
```

---

## 🛠 Technology Stack

### Frontend
- **React 19** with Modern Functional Hooks
- **Vite 8** for high-performance builds
- **React Router 7** for Single Page Application navigation
- **Framer Motion** for cinematic UI animations
- **Lucide React** for modern interface icons
- **Axios** with JWT interceptors for API communication

### Backend
- **Python 3.11+**
- **Flask 3.0+** RESTful API Architecture
- **SQLAlchemy 2.0+** Object-Relational Mapper
- **Flask-JWT-Extended** for stateless authentication
- **Flask-CORS** for secure cross-origin requests
- **Gunicorn** production WSGI HTTP server

### Machine Learning & Data Science
- **Scikit-learn**: TF-IDF Vectorizer (25,000 features, sublinear term frequency)
- **SciPy**: Sparse Compressed Row (`csr_matrix`) matrices and cosine similarity
- **NumPy & Pandas**: Data manipulation and centered rating matrix operations
- **Joblib**: Efficient serialization of trained vectorizer artifacts

### Datasets
- **IMDb**: Canonical titles, release years, official genres, IMDb ratings, vote counts, directors, and cast (`title.basics`, `title.ratings`, `title.crew`).
- **MovieLens**: 100,836 real user ratings and bipartite interaction pairs (`ml-latest-small`).
- **TMDB**: High-resolution movie posters, backdrops, plot overviews, and keyword tags.

---

## 📐 Recommendation Methodology

CineMatch computes recommendation affinity scores using a weighted hybrid formulation:

$$\text{Final Score} = 0.30 \cdot S_{\text{content}} + 0.25 \cdot S_{\text{collab}} + 0.20 \cdot S_{\text{pref}} + 0.10 \cdot S_{\text{mood}} + 0.05 \cdot S_{\text{context}} + 0.10 \cdot R_{\text{norm}} + 0.05 \cdot B_{\text{pop}}$$

Where:
1. **Content Similarity ($S_{\text{content}}$)**: Angular distance on the unit hypersphere in $\mathbb{R}^{25000}$:
   $$S_{\text{content}}(\mathbf{u}, \mathbf{v}) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|_2 \|\mathbf{v}\|_2}$$
2. **Collaborative Similarity ($S_{\text{collab}}$)**: Item-item similarity derived from centered user-rating matrices in the bipartite graph partition.
3. **User Preference Vector ($S_{\text{pref}}$)**: Exponentially weighted moving genre affinity reflecting user interaction histories.
4. **Mood & Context Matching ($S_{\text{mood}}, S_{\text{context}}$)**: Soft matching penalties evaluating runtime compatibility and genre-mood correlation.
5. **Normalized Rating ($R_{\text{norm}}$)**: Bayesian-damped IMDb rating normalized to $[0, 1]$.

---

## 🗄 Database Structure

The relational database (`database/schema.sql`) contains five core tables:

1. `users`: Stores user credentials (`password_hash` via bcrypt), profile metadata, and account timestamps.
2. `movies`: Unified catalogue containing cross-mapped external identifiers (`imdb_id`, `movielens_id`, `tmdb_id`), ratings, runtime, genres, poster URLs, and cast.
3. `user_interactions`: Implicit tracking of user behaviors (`click`, `search`, `view`, `watchlist_add`, `mood_search`).
4. `ratings`: Explicit user ratings with timestamps and optional reviews.
5. `watchlist`: User-saved movies for later viewing, indexed for sub-millisecond retrieval.

---

## 💻 Local Installation & Setup

### Prerequisites
- **Node.js 18+** & **npm**
- **Python 3.11+**
- **Git**
- Optional: **MySQL 8.0+** (SQLite is automatically used if MySQL is not running)

### 1. Clone the Repository
```bash
git clone https://github.com/Sh3eyaSom4anshi/Cinematch.git
cd Cinematch
```

### 2. Backend Setup
```bash
# Create virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Configure environment variables
cp .env.example .env

# Run backend development server
python backend/run.py
```
The API server will be available at `http://127.0.0.1:5000`.

### 3. Frontend Setup
```bash
# In a new terminal:
cd frontend
npm install

# Run frontend development server
npm run dev
```
The application will launch at `http://localhost:5173`.

### 4. Running Backend Tests
```bash
python -m pytest backend/tests/ -v
```

---

## ☁️ Deployment Instructions

### Unified Single-URL Deployment on Render

CineMatch includes a unified **[render.yaml](render.yaml)** Blueprint and **[build.sh](build.sh)** pipeline so both the React frontend and Flask + ML backend run from **one public URL** ([https://cinematch-backend-7vwz.onrender.com/](https://cinematch-backend-7vwz.onrender.com/)):

1. Connect the GitHub repository (`Sh3eyaSom4anshi/Cinematch`) to [Render](https://render.com/).
2. Render runs `bash build.sh` to install Python dependencies and compile `frontend/dist/`.
3. Gunicorn serves both the REST APIs (`/api/*`) and React SPA static assets + client routing fallback (`/`, `/about`, `/contact`, `/movie/:id`, etc.).
4. Configure optional environment variables in the Render Dashboard:
   - **Persistent Database:** `DATABASE_URL` (PostgreSQL or MySQL connection string)
   - **Contact Us Email Delivery:** `RESEND_API_KEY` + `CONTACT_FROM_EMAIL` (or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_USE_TLS=1`)

---

## 👥 Project Creators

This project was engineered, developed, and evaluated by:

- **Shreya Somwanshi** — Project Developer (`shreya.1262030031@vit.edu`)
- **Vaishnavi Mundhe** — Project Developer (`vaishnavi.12620400@vit.edu`)
- **Diksha Dhanve** — Project Developer (`diksha.12620575@vit.edu`)
- **Shreyal Khasare** — Project Developer (`shreyal.1262030076@vit.edu`)

---

## 🎓 Faculty Mentor

**Under the Guidance Of:**

**Prof. Pooja More**  
Professor, Department of Computer Science & Engineering (AI & ML)  
**Vishwakarma Institute of Technology, Pune (VIT Pune)**  
Bibwewadi, Pune, Maharashtra 411037

---

## 📄 License

This project is licensed for academic and educational evaluation at Vishwakarma Institute of Technology, Pune.
