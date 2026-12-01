import json
import time
from unittest.mock import patch, MagicMock


def test_tmdb_id_resolution_no_collision(client):
    """Ensure TMDB IDs <= 10289 (e.g., 155 The Dark Knight, 680 Pulp Fiction) resolve accurately."""
    res = client.get("/api/movies/155")
    assert res.status_code == 200
    assert res.json["title"] in ("The Dark Knight", "Dark Knight, The")
    assert res.json["tmdb_id"] == 155

    sim = client.get("/api/movies/155/similar?limit=6")
    assert sim.status_code == 200
    assert len(sim.json["results"]) == 6
    assert all(m["tmdb_id"] != 155 for m in sim.json["results"])


def test_inception_details_and_similar_movies(client):
    """Ensure Inception (tmdb_id=27205) loads both movie details and non-self similar movies."""
    res = client.get("/api/movies/27205")
    assert res.status_code == 200
    assert res.json["title"] == "Inception"
    assert res.json["release_year"] == 2010

    sim = client.get("/api/movies/27205/similar?limit=12")
    assert sim.status_code == 200
    results = sim.json["results"]
    assert len(results) == 12
    assert all(m["tmdb_id"] != 27205 and m["title"] != "Inception" for m in results)


def test_strict_valid_json_no_nan_anywhere(client, auth_headers):
    """Ensure no API endpoint emits non-standard NaN or Infinity tokens that break JS JSON.parse()."""
    def reject_nonstandard_json_constant(const):
        raise ValueError(f"Non-standard JSON constant emitted: {const}")

    endpoints = [
        ("GET", "/api/recommendations?limit=24", None, None),
        ("GET", "/api/movies/1058424/similar?limit=12", None, None),
        ("GET", "/api/movies/969681/similar?limit=12", None, None),
        ("POST", "/api/recommendations/mood-context", {"mood": "thrilling", "context": "weekend", "limit": 16}, None),
        ("GET", "/api/recommendations/dashboard", None, auth_headers),
    ]
    for meth, path, payload, hdrs in endpoints:
        if meth == "GET":
            res = client.get(path, headers=hdrs)
        else:
            res = client.post(path, json=payload, headers=hdrs)
        assert res.status_code == 200
        raw_txt = res.data.decode("utf-8")
        json.loads(raw_txt, parse_constant=reject_nonstandard_json_constant)


def test_interaction_rating_watchlist_on_unseeded_movie(client, auth_headers):
    """Ensure liking, rating, and watchlisting an unseeded movie (e.g., Inception 27205) succeeds cleanly."""
    # Like Inception
    like_res = client.post("/api/interactions", headers=auth_headers, json={"tmdb_id": 27205, "action": "like"})
    assert like_res.status_code == 201
    assert like_res.json["interaction"]["tmdb_id"] == 27205

    # Rate Inception
    rate_res = client.post("/api/ratings", headers=auth_headers, json={"tmdb_id": 27205, "rating": 9.0})
    assert rate_res.status_code == 201

    # Watchlist Inception
    wl_res = client.post("/api/watchlist", headers=auth_headers, json={"tmdb_id": 27205})
    assert wl_res.status_code in (200, 201)


def test_genre_filtered_recommendations(client):
    """Ensure genre query parameter returns matching recommendations and excludes empty false positives."""
    res = client.get("/api/recommendations?limit=12&genre=Horror")
    assert res.status_code == 200
    items = res.json["results"]
    assert len(items) == 12
    assert all("Horror" in m["genres"] for m in items)


def test_extended_mood_and_context_mappings(client):
    """Ensure spooky/inspired moods and date-night/friends contexts produce valid mood/context scores."""
    res = client.post("/api/recommendations/mood-context", json={
        "mood": "spooky",
        "context": "date-night",
        "limit": 10
    })
    assert res.status_code == 200
    items = res.json["results"]
    assert len(items) == 10
    assert any(m["mood_score"] > 0 for m in items)


def test_contact_validation_and_unconfigured_failure(client, monkeypatch):
    """Verify validation and honest 503 failure when no email provider is configured."""
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    monkeypatch.delenv("SMTP_HOST", raising=False)
    monkeypatch.delenv("SMTP_USER", raising=False)
    monkeypatch.delenv("SMTP_PASSWORD", raising=False)

    # Validation check
    bad = client.post("/api/contact", json={"name": "A", "email": "not-an-email", "subject": "Hi", "message": "Short"})
    assert bad.status_code == 400

    # Honest 503 when not configured
    res = client.post("/api/contact", json={
        "name": "Test User",
        "email": "user@example.com",
        "subject": "Testing Contact Form",
        "message": "This is a real test message verifying delivery requirements."
    })
    assert res.status_code == 503
    assert "not configured" in res.json["error"].lower()


def test_contact_resend_delivery_and_duplicate_guard(client, monkeypatch):
    """Verify Resend API delivery sets Reply-To & all 4 recipients, and blocks duplicate double-submit."""
    monkeypatch.setenv("RESEND_API_KEY", "re_test_dummy_key_12345")
    monkeypatch.delenv("SMTP_HOST", raising=False)

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.content = b'{"id": "email_12345"}'
    mock_resp.json.return_value = {"id": "email_12345"}

    unique_msg = f"Testing real contact email delivery at {time.time()}."
    with patch("app.services.email_service.requests.post", return_value=mock_resp) as mock_post:
        res = client.post("/api/contact", json={
            "name": "Alice Viewer",
            "email": "alice@example.com",
            "subject": "Great Movie Recommendations",
            "message": unique_msg,
        })
        assert res.status_code == 200
        assert res.json["provider"] == "resend"
        assert res.json["recipients_count"] == 4

        # Verify Reply-To and all 4 developer addresses in Resend payload
        sent_payload = mock_post.call_args.kwargs["json"]
        assert sent_payload["reply_to"] == "Alice Viewer <alice@example.com>"
        assert len(sent_payload["to"]) == 4
        assert "shreyasomwanshi2507@gmail.com" in sent_payload["to"]
        assert "vaishnavimundhe48@gmail.com" in sent_payload["to"]
        assert "dikshadhanve4@gmail.com" in sent_payload["to"]
        assert "Shreyalkhasre@gmail.com" in sent_payload["to"]

    # Immediate duplicate submission must be rejected with 429
    dup = client.post("/api/contact", json={
        "name": "Alice Viewer",
        "email": "alice@example.com",
        "subject": "Great Movie Recommendations",
        "message": unique_msg,
    })
    assert dup.status_code == 429
