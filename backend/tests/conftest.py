import os
import sys
import pytest

# Ensure backend and repository root in sys.path
TEST_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(TEST_DIR)
ROOT_DIR = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)
sys.path.insert(0, ROOT_DIR)

from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.models.user import User
from app.models.movie import Movie
from database.seed_movies import seed_movies


@pytest.fixture(scope="session")
def app():
    """Create Flask test application with in-memory SQLite."""
    test_app = create_app(TestConfig)
    with test_app.app_context():
        db.create_all()
        # Seed test movies
        seed_movies()
        yield test_app
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def runner(app):
    return app.test_cli_runner()


@pytest.fixture
def auth_headers(client):
    """Register and log in a synthetic test user, returning auth headers."""
    email = "testuser@discovery.netflix.imdb"
    password = "SecurePassword123!"
    client.post("/api/auth/register", json={
        "name": "Alex Mercer",
        "email": email,
        "password": password
    })
    login_res = client.post("/api/auth/login", json={
        "email": email,
        "password": password
    })
    token = login_res.json["access_token"]
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }


@pytest.fixture
def second_user_headers(client):
    """Register and log in a second test user for cross-user isolation testing."""
    email = "seconduser@discovery.netflix.imdb"
    password = "SecurePassword456!"
    client.post("/api/auth/register", json={
        "name": "Jordan Hayes",
        "email": email,
        "password": password
    })
    login_res = client.post("/api/auth/login", json={
        "email": email,
        "password": password
    })
    token = login_res.json["access_token"]
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
