import pytest


def test_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json
    assert data["status"] == "healthy"
    assert data["ml_engine_loaded"] is True
    assert data["indexed_movies"] >= 599


def test_auth_registration_and_duplicate_handling(client):
    unique_email = "newuser_99@test.com"
    # Success registration
    res = client.post("/api/auth/register", json={
        "name": "Sarah Connor",
        "email": unique_email,
        "password": "Password789!"
    })
    assert res.status_code == 201
    assert "access_token" in res.json
    assert res.json["user"]["email"] == unique_email

    # Duplicate registration rejection
    dup_res = client.post("/api/auth/register", json={
        "name": "Sarah Connor Duplicate",
        "email": unique_email,
        "password": "Password789!"
    })
    assert dup_res.status_code == 409
    assert "already exists" in dup_res.json["error"]


def test_auth_login_invalid_credentials(client):
    res = client.post("/api/auth/login", json={
        "email": "nonexistent@test.com",
        "password": "WrongPassword!"
    })
    assert res.status_code == 401
    assert "Invalid email or password" in res.json["error"]


def test_protected_routes_require_auth(client):
    res = client.get("/api/auth/me")
    assert res.status_code == 401

    res_wl = client.get("/api/watchlist")
    assert res_wl.status_code == 401

    res_prof = client.get("/api/profile")
    assert res_prof.status_code == 401


def test_movie_search_and_categories(client):
    # Search
    res = client.get("/api/movies/search?q=Spider")
    assert res.status_code == 200
    data = res.json
    assert data["total_results"] >= 1
    assert any("Spider" in m["title"] for m in data["results"])

    # Categories
    cat_res = client.get("/api/movies/categories")
    assert cat_res.status_code == 200
    cats = cat_res.json
    assert "trending" in cats
    assert "indian_cinema" in cats
    assert "korean_cinema" in cats
    assert len(cats["trending"]) > 0


def test_movie_details_and_similar(client):
    # Spider-Man TMDB ID: 969681
    res = client.get("/api/movies/969681")
    assert res.status_code == 200
    movie = res.json
    assert movie["title"] == "Spider-Man: Brand New Day"
    assert "genres" in movie
    assert isinstance(movie["genres"], list)
    assert movie["user_state"]["is_liked"] is False

    # Similar movies
    sim_res = client.get("/api/movies/969681/similar?limit=5")
    assert sim_res.status_code == 200
    sim_list = sim_res.json["results"]
    assert len(sim_list) == 5
    # Verify source movie excluded
    assert all(m["tmdb_id"] != 969681 for m in sim_list)
    assert "similarity_score" in sim_list[0]
    assert "discrete_math_metrics" in sim_list[0]


def test_user_interaction_flow(client, auth_headers):
    # Like Spider-Man
    res = client.post("/api/interactions", headers=auth_headers, json={
        "tmdb_id": 969681,
        "action": "like"
    })
    assert res.status_code == 201
    assert res.json["interaction"]["action"] == "like"

    # Verify interaction history
    hist_res = client.get("/api/interactions/history", headers=auth_headers)
    assert hist_res.status_code == 200
    assert hist_res.json["total"] >= 1

    # Verify genre preferences
    pref_res = client.get("/api/interactions/preferences", headers=auth_headers)
    assert pref_res.status_code == 200
    assert len(pref_res.json["genre_scores"]) > 0


def test_watchlist_duplicate_prevention_and_delete(client, auth_headers):
    # Add to watchlist
    res = client.post("/api/watchlist", headers=auth_headers, json={"tmdb_id": 969681})
    assert res.status_code in [200, 201]

    # Duplicate addition
    dup_res = client.post("/api/watchlist", headers=auth_headers, json={"tmdb_id": 969681})
    assert dup_res.status_code == 200
    assert "already in your watchlist" in dup_res.json["message"]

    # Verify in list
    list_res = client.get("/api/watchlist", headers=auth_headers)
    assert list_res.status_code == 200
    assert any(item["tmdb_id"] == 969681 for item in list_res.json["watchlist"])

    # Remove
    del_res = client.delete("/api/watchlist/969681", headers=auth_headers)
    assert del_res.status_code == 200

    # Verify removed
    list_res_after = client.get("/api/watchlist", headers=auth_headers)
    assert all(item["tmdb_id"] != 969681 for item in list_res_after.json["watchlist"])


def test_ratings_create_and_update(client, auth_headers):
    # Rate 8.5
    res = client.post("/api/ratings", headers=auth_headers, json={
        "tmdb_id": 969681,
        "rating": 8.5
    })
    assert res.status_code == 201
    assert res.json["rating"]["rating"] == 8.5

    # Update to 9.5
    up_res = client.post("/api/ratings", headers=auth_headers, json={
        "tmdb_id": 969681,
        "rating": 9.5
    })
    assert up_res.status_code == 200
    assert up_res.json["rating"]["rating"] == 9.5


def test_personalized_recommendations_and_mood(client, auth_headers):
    # Request personalized recommendations
    rec_res = client.get("/api/recommendations", headers=auth_headers)
    assert rec_res.status_code == 200
    recs = rec_res.json["results"]
    assert len(recs) > 0
    # Already liked movie should be excluded from new recommendations
    assert all(m["tmdb_id"] != 969681 for m in recs)

    # Mood endpoint
    mood_res = client.post("/api/recommendations/mood", headers=auth_headers, json={
        "mood": "thrilling",
        "context": "weekend"
    })
    assert mood_res.status_code == 200
    mood_recs = mood_res.json["results"]
    assert len(mood_recs) > 0
    assert "mood_score" in mood_recs[0]
    assert "final_score" in mood_recs[0]


def test_cross_user_isolation(client, auth_headers, second_user_headers):
    # User 1 adds movie 969681 to watchlist
    client.post("/api/watchlist", headers=auth_headers, json={"tmdb_id": 969681})

    # User 2 watchlist must be empty
    user2_wl = client.get("/api/watchlist", headers=second_user_headers)
    assert user2_wl.status_code == 200
    assert all(item["tmdb_id"] != 969681 for item in user2_wl.json["watchlist"])

    # User 2 cannot delete User 1's watchlist entry
    del_res = client.delete("/api/watchlist/969681", headers=second_user_headers)
    assert del_res.status_code == 404


def test_autocomplete_and_analytics(client, auth_headers):
    # Test Autocomplete
    ac_res = client.get("/api/movies/autocomplete?q=Toy")
    assert ac_res.status_code == 200
    assert "results" in ac_res.json
    assert len(ac_res.json["results"]) > 0
    assert any("Toy Story" in m["title"] for m in ac_res.json["results"])

    # Test Analytics
    an_res = client.get("/api/analytics")
    assert an_res.status_code == 200
    an_data = an_res.json
    assert "catalog_stats" in an_data
    assert an_data["catalog_stats"]["total_movies"] >= 9000
    assert "discrete_mathematics" in an_data
    assert "set_theory" in an_data["discrete_mathematics"]

    # Test Recommendations Dashboard
    dash_res = client.get("/api/recommendations/dashboard", headers=auth_headers)
    assert dash_res.status_code == 200
    dash_data = dash_res.json
    assert "recommended_for_you" in dash_data
    assert "because_you_watched" in dash_data
    assert "based_on_taste" in dash_data
    assert "continue_exploring" in dash_data
