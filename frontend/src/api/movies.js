import client from './client';

let cachedGenres = null;
const categoriesCache = new Map();
const CATEGORIES_TTL_MS = 60 * 1000;

export const moviesApi = {
  getMovies: (params = {}) => client.get('/movies', { params }).then((res) => res.data),
  searchMovies: (params = {}) => {
    if (typeof params === 'string') {
      params = { q: params };
    }
    return client.get('/movies/search', { params }).then((res) => res.data);
  },
  autocomplete: (q, limit = 8) =>
    client.get('/movies/autocomplete', { params: { q, limit } }).then((res) => res.data),
  getPopularSearches: () =>
    client.get('/movies/searches/popular').then((res) => res.data),
  getRecentSearches: () =>
    client.get('/movies/searches/recent').then((res) => res.data),
  getMovieDetails: (id) => client.get(`/movies/${id}`).then((res) => res.data),
  getSimilarMovies: (id, limit = 10) =>
    client.get(`/movies/${id}/similar`, { params: { limit } }).then((res) => res.data),
  getGenres: async () => {
    if (cachedGenres) return cachedGenres;
    const res = await client.get('/movies/genres').then((r) => r.data);
    if (res?.genres?.length > 0) cachedGenres = res;
    return res;
  },
  getCategories: async () => {
    const authKey = localStorage.getItem('token') ? 'auth' : 'guest';
    const entry = categoriesCache.get(authKey);
    if (entry && Date.now() - entry.ts < CATEGORIES_TTL_MS) {
      return entry.data;
    }
    const res = await client.get('/movies/categories').then((r) => r.data);
    if (res && typeof res === 'object' && Object.keys(res).length > 0) {
      categoriesCache.set(authKey, { data: res, ts: Date.now() });
    }
    return res;
  },
  clearCache: () => {
    categoriesCache.clear();
  },
};
