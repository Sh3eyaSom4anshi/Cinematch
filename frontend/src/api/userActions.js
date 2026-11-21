import client from './client';

export const interactionsApi = {
  addInteraction: (tmdbId, action) =>
    client.post('/interactions', { tmdb_id: tmdbId, action }).then((res) => res.data),
  getHistory: () =>
    client.get('/interactions/history').then((res) => res.data),
  getWatchHistory: () =>
    client.get('/interactions/watch-history').then((res) => res.data),
  getPreferences: () =>
    client.get('/interactions/preferences').then((res) => res.data),
};

export const ratingsApi = {
  rateMovie: (tmdbId, rating) =>
    client.post('/ratings', { tmdb_id: tmdbId, rating }).then((res) => res.data),
  getRatings: () =>
    client.get('/ratings').then((res) => res.data),
};

export const watchlistApi = {
  getWatchlist: () =>
    client.get('/watchlist').then((res) => res.data),
  addToWatchlist: (tmdbId) =>
    client.post('/watchlist', { tmdb_id: tmdbId }).then((res) => res.data),
  removeFromWatchlist: (tmdbId) =>
    client.delete(`/watchlist/${tmdbId}`).then((res) => res.data),
};

export const profileApi = {
  getProfile: () => client.get('/profile').then((res) => res.data),
  updateProfile: (data) => client.put('/profile', data).then((res) => res.data),
  getPreferences: () => client.get('/profile/preferences').then((res) => res.data),
  updatePreferences: (data) => client.post('/profile/preferences', data).then((res) => res.data),
  completeOnboarding: (data) => client.post('/profile/onboarding', data).then((res) => res.data),
  getStats: () => client.get('/profile/stats').then((res) => res.data),
};
