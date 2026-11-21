from app.models.user import User
from app.models.movie import Movie
from app.models.genre import Genre, MovieGenre
from app.models.interaction import Interaction
from app.models.rating import Rating
from app.models.watch_history import WatchHistory
from app.models.watchlist import Watchlist
from app.models.user_preference import UserPreference
from app.models.search_history import SearchHistory

__all__ = [
    "User",
    "Movie",
    "Genre",
    "MovieGenre",
    "Interaction",
    "Rating",
    "WatchHistory",
    "Watchlist",
    "UserPreference",
    "SearchHistory",
]
