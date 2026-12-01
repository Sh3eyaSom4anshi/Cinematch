from app.routes.auth import auth_bp
from app.routes.movies import movies_bp
from app.routes.recommendations import recommendations_bp
from app.routes.interactions import interactions_bp
from app.routes.ratings import ratings_bp
from app.routes.watchlist import watchlist_bp
from app.routes.profile import profile_bp
from app.routes.contact import contact_bp

__all__ = [
    "auth_bp",
    "movies_bp",
    "recommendations_bp",
    "interactions_bp",
    "ratings_bp",
    "watchlist_bp",
    "profile_bp",
    "contact_bp",
]
