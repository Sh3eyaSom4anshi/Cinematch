import os
from datetime import timedelta
from dotenv import load_dotenv

# Load .env if present
base_dir = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))
env_path = os.path.join(base_dir, ".env")
if os.path.exists(env_path):
    load_dotenv(env_path)


class Config:
    """Base application configuration."""
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-324454db-super-secure-production-ready-key-2026")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-key-324454db-super-secure-production-ready-jwt-2026")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        minutes=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", 1440))
    )
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"

    # CORS configuration
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
        ).split(",")
        if origin.strip()
    ]

    # Database configuration
    MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", 3306))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "movie_recommendation_db")

    # Determine default SQLAlchemy DB URI
    custom_db_url = os.getenv("DATABASE_URL")
    if custom_db_url:
        # Render PostgreSQL uses postgres:// prefix; SQLAlchemy 2.0 requires postgresql://
        if custom_db_url.startswith("postgres://"):
            custom_db_url = "postgresql://" + custom_db_url[len("postgres://"):]
        SQLALCHEMY_DATABASE_URI = custom_db_url
    else:
        # Default to MySQL with PyMySQL (automatically falls back to SQLite if unreachable)
        mysql_url = f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}?charset=utf8mb4"
        SQLALCHEMY_DATABASE_URI = mysql_url

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_recycle": 280,
        "pool_pre_ping": True,
    } if custom_db_url or MYSQL_HOST != "localhost" else {}

    # TMDB optional credentials
    TMDB_API_KEY = os.getenv("TMDB_API_KEY")
    TMDB_BEARER_TOKEN = os.getenv("TMDB_BEARER_TOKEN")


class TestConfig(Config):
    """Testing configuration using in-memory or file SQLite."""
    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "test-jwt-secret-key-super-secure-length-over-32-bytes-production"
    SECRET_KEY = "test-secret-key-super-secure-length-over-32-bytes-production"
