import os
import glob
import pytest
from app import create_app
from app.config import TestConfig


@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.test_client() as test_client:
        yield test_client


def test_spa_root_serves_html(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.content_type
    assert b"<!doctype html>" in response.data or b"<html" in response.data
    assert b"CineMatch" in response.data


def test_spa_client_routes_serve_html(client):
    routes = [
        "/about",
        "/contact",
        "/movie/27205",
        "/recommendations",
        "/dashboard",
        "/watchlist",
        "/login",
        "/register",
        "/mood",
    ]
    for route in routes:
        response = client.get(route)
        assert response.status_code == 200, f"Route {route} failed with {response.status_code}"
        assert "text/html" in response.content_type
        assert b"<!doctype html>" in response.data or b"<html" in response.data


def test_static_assets_served_correctly(client):
    # Test favicon
    fav = client.get("/favicon.svg")
    assert fav.status_code == 200
    assert "image/svg+xml" in fav.content_type

    # Test compiled JS/CSS from assets
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    js_files = glob.glob(os.path.join(base_dir, "frontend", "dist", "assets", "*.js"))
    assert len(js_files) > 0, "No compiled JS assets found in frontend/dist/assets"

    js_rel = "/" + os.path.relpath(js_files[0], os.path.join(base_dir, "frontend", "dist")).replace("\\", "/")
    js_resp = client.get(js_rel)
    assert js_resp.status_code == 200
    assert "javascript" in js_resp.content_type


def test_api_routes_not_intercepted_by_spa(client):
    # Health endpoint returns JSON
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.is_json
    data = health.get_json()
    assert data["status"] == "healthy"
    assert "indexed_movies" in data

    # Movie search returns JSON
    search = client.get("/api/movies/search?q=Inception")
    assert search.status_code == 200
    assert search.is_json
    search_data = search.get_json()
    assert "results" in search_data
    assert len(search_data["results"]) > 0

    # Nonexistent API route returns JSON 404, NOT HTML
    missing = client.get("/api/nonexistent_endpoint")
    assert missing.status_code == 404
    assert missing.is_json
    assert missing.get_json()["error"] == "Not found"
