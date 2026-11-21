import client from './client';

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
  getGenres: () => client.get('/movies/genres').then((res) => res.data),
  getCategories: () => client.get('/movies/categories').then((res) => res.data),
};
