import os
import logging
from flask import Flask, jsonify
from sqlalchemy.exc import OperationalError
from app.config import Config
from app.extensions import db, jwt, cors
from ml.recommendation_engine import get_engine

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize CORS
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    # Test database connectivity and handle fallback if MySQL is offline
    db_uri = app.config.get("SQLALCHEMY_DATABASE_URI", "")
    if "mysql" in db_uri and not app.config.get("TESTING"):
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

    # Pre-load ML Recommendation Engine once at startup
    try:
        logger.info("Initializing ML recommendation engine...")
        get_engine()
        logger.info("ML recommendation engine ready.")
    except Exception as e:
        logger.error(f"Failed to pre-load ML recommendation engine: {e}")

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.movies import movies_bp
    from app.routes.recommendations import recommendations_bp
    from app.routes.interactions import interactions_bp
    from app.routes.ratings import ratings_bp
    from app.routes.watchlist import watchlist_bp
    from app.routes.profile import profile_bp
    from app.routes.analytics import analytics_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(movies_bp)
    app.register_blueprint(recommendations_bp)
    app.register_blueprint(interactions_bp)
    app.register_blueprint(ratings_bp)
    app.register_blueprint(watchlist_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(analytics_bp)

    # Global health check endpoint
    @app.route("/api/health", methods=["GET"])
    def health_check():
        engine = get_engine()
        return jsonify({
            "status": "healthy",
            "service": "Netflix x IMDb Movie Recommendation API",
            "ml_engine_loaded": engine.is_loaded,
            "indexed_movies": len(engine.movies_df),
            "database_uri_type": "mysql" if "mysql" in app.config["SQLALCHEMY_DATABASE_URI"] else "sqlite",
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
