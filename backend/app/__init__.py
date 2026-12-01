import os
import gzip
import math
import logging
from flask import Flask, jsonify, request, send_from_directory
from flask.json.provider import DefaultJSONProvider
from sqlalchemy.exc import OperationalError
from app.config import Config
from app.extensions import db, jwt, cors
from ml.recommendation_engine import get_engine

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def _sanitize_for_json(obj):
    """Recursively convert NaN/Infinity floats into JSON null so browsers never fail JSON.parse."""
    if isinstance(obj, float):
        return None if (math.isnan(obj) or math.isinf(obj)) else obj
    if isinstance(obj, dict):
        return {k: _sanitize_for_json(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_sanitize_for_json(v) for v in obj]
    return obj


class StrictSafeJSONProvider(DefaultJSONProvider):
    def dumps(self, obj, **kwargs):
        kwargs.setdefault("allow_nan", False)
        try:
            return super().dumps(obj, **kwargs)
        except ValueError:
            return super().dumps(_sanitize_for_json(obj), **kwargs)


def create_app(config_class=Config):
    # Locate frontend build directory for unified single-URL serving
    base_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.dirname(base_dir)
    root_dir = os.path.dirname(backend_dir)
    dist_dir = os.path.join(root_dir, "frontend", "dist")

    app = Flask(
        __name__,
        static_folder=dist_dir,
        static_url_path="",
    )
    app.json = StrictSafeJSONProvider(app)
    app.config.from_object(config_class)

    # Initialize CORS
    cors_origins = app.config.get("CORS_ORIGINS", "*")
    if cors_origins == ["*"] or cors_origins == "*":
        cors.init_app(app, resources={r"/api/*": {"origins": "*"}})
    else:
        cors.init_app(app, resources={r"/api/*": {"origins": cors_origins}}, supports_credentials=True)

    # Test database connectivity and handle fallback if MySQL is offline
    db_uri = app.config.get("SQLALCHEMY_DATABASE_URI", "")
    is_render_without_mysql = bool(os.getenv("RENDER")) and os.getenv("MYSQL_HOST", "localhost") == "localhost" and not os.getenv("DATABASE_URL")
    if "mysql" in db_uri and not app.config.get("TESTING"):
        if is_render_without_mysql:
            logger.info("Render environment detected without external MySQL/DATABASE_URL; using SQLite instance.")
            os.makedirs(app.instance_path, exist_ok=True)
            sqlite_fallback = f"sqlite:///{os.path.join(app.instance_path, 'movie_recommendation.db')}"
            app.config["SQLALCHEMY_DATABASE_URI"] = sqlite_fallback
        else:
            try:
                import pymysql
                from sqlalchemy import create_engine, text
                test_engine = create_engine(db_uri, connect_args={"connect_timeout": 2})
                with test_engine.connect() as conn:
                    conn.execute(text("SELECT 1"))
                logger.info("Successfully connected to MySQL database.")
            except Exception as e:
                logger.warning(
                    f"MySQL connection check failed ({e}). "
                    "Falling back to local SQLite instance for continuous operation."
                )
                os.makedirs(app.instance_path, exist_ok=True)
                sqlite_fallback = f"sqlite:///{os.path.join(app.instance_path, 'movie_recommendation.db')}"
                app.config["SQLALCHEMY_DATABASE_URI"] = sqlite_fallback

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)

    # Pre-load ML Recommendation Engine and pre-warm categories feed at startup
    try:
        logger.info("Initializing ML recommendation engine...")
        get_engine()
        logger.info("ML recommendation engine ready.")
        from app.services.movie_service import MovieService
        MovieService.get_categories()
        logger.info("Home discovery categories pre-warmed successfully.")
    except Exception as e:
        logger.error(f"Failed to pre-load ML recommendation engine or categories: {e}")

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.movies import movies_bp
    from app.routes.recommendations import recommendations_bp
    from app.routes.interactions import interactions_bp
    from app.routes.ratings import ratings_bp
    from app.routes.watchlist import watchlist_bp
    from app.routes.profile import profile_bp
    from app.routes.analytics import analytics_bp
    from app.routes.contact import contact_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(movies_bp)
    app.register_blueprint(recommendations_bp)
    app.register_blueprint(interactions_bp)
    app.register_blueprint(ratings_bp)
    app.register_blueprint(watchlist_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(contact_bp)

    # Lightweight Gzip compression for JSON & static text assets to cut network latency
    @app.after_request
    def compress_response(response):
        accept_encoding = request.headers.get("Accept-Encoding", "")
        if (
            "gzip" not in accept_encoding.lower()
            or response.status_code < 200
            or response.status_code >= 300
            or response.direct_passthrough
            or "Content-Encoding" in response.headers
        ):
            return response

        mimetype = response.mimetype or ""
        compressible = (
            mimetype.startswith("application/json")
            or mimetype.startswith("text/")
            or mimetype == "application/javascript"
            or mimetype == "image/svg+xml"
        )
        if not compressible:
            return response

        data = response.get_data()
        if len(data) < 1024:
            return response

        compressed = gzip.compress(data, compresslevel=6)
        response.set_data(compressed)
        response.headers["Content-Encoding"] = "gzip"
        response.headers["Content-Length"] = len(compressed)
        response.headers["Vary"] = "Accept-Encoding"
        return response

    # Global health check endpoint
    @app.route("/api/health", methods=["GET"])
    def health_check():
        engine = get_engine()
        db_uri = app.config["SQLALCHEMY_DATABASE_URI"]
        db_type = "postgresql" if "postgres" in db_uri else ("mysql" if "mysql" in db_uri else "sqlite")
        return jsonify({
            "status": "healthy",
            "service": "CineMatch Movie Recommendation API",
            "ml_engine_loaded": engine.is_loaded,
            "indexed_movies": len(engine.movies_df),
            "database_uri_type": db_type,
        }), 200

    # SPA Frontend and Static Asset Serving Route (Unified Single-URL Architecture)
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        # 1. Do not intercept /api routes (these return 404 JSON if not matched by blueprints)
        if path.startswith("api/") or path == "api":
            return jsonify({"error": "Not found", "message": "API endpoint was not found."}), 404

        # 2. If a physical static file exists in dist (e.g. assets/*, favicon.svg, images/*), serve it
        target = os.path.join(dist_dir, path)
        if path != "" and os.path.isfile(target):
            resp = send_from_directory(dist_dir, path)
            if path.startswith("assets/"):
                resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            return resp

        # 3. SPA Fallback: serve index.html for all client routes (/about, /contact, /movie/<id>, /dashboard, etc.)
        index_file = os.path.join(dist_dir, "index.html")
        if os.path.isfile(index_file):
            resp = send_from_directory(dist_dir, "index.html")
            resp.headers["Cache-Control"] = "no-cache"
            return resp

        # 4. Fallback if frontend build files are not found
        return jsonify({
            "service": "CineMatch API & Movie Discovery Platform",
            "status": "online",
            "message": "Frontend build files not found in frontend/dist. Build frontend using 'npm --prefix frontend run build'.",
            "health_check": "/api/health",
        }), 200

    # Error Handlers
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Bad request", "message": str(error)}), 400

    @app.errorhandler(401)
    def unauthorized(error):
        return jsonify({"error": "Unauthorized", "message": "Authentication required."}), 401

    @app.errorhandler(403)
    def forbidden(error):
        return jsonify({"error": "Forbidden", "message": "Access denied."}), 403

    @app.errorhandler(404)
    def not_found(error):
        # API requests get clean JSON 404
        if request.path.startswith("/api"):
            return jsonify({"error": "Not found", "message": "Requested API resource was not found."}), 404
        # Non-API requests serve SPA index.html so React Router handles the route
        index_file = os.path.join(dist_dir, "index.html")
        if os.path.isfile(index_file):
            return send_from_directory(dist_dir, "index.html")
        return jsonify({"error": "Not found", "message": "Requested resource was not found."}), 404

    @app.errorhandler(500)
    def internal_server_error(error):
        logger.error(f"Internal server error: {error}")
        return jsonify({"error": "Internal server error", "message": "An unexpected error occurred."}), 500

    # Create tables automatically if needed
    with app.app_context():
        try:
            db.create_all()
        except Exception as e:
            logger.warning(f"db.create_all() notice: {e}")

    return app
