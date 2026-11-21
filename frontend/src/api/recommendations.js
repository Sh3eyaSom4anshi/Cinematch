import client from './client';

export const recommendationsApi = {
  getPersonalized: (params = {}) =>
    client.get('/recommendations', { params }).then((res) => res.data),
  getDashboard: () =>
    client.get('/recommendations/dashboard').then((res) => res.data),
  getSimilar: (id, limit = 10) =>
    client.get(`/recommendations/similar/${id}`, { params: { limit } }).then((res) => res.data),
  getMoodRecommendations: (mood, context, limit = 16) =>
    client.post('/recommendations/mood-context', { mood, context, limit }).then((res) => res.data),
  getDiscreteMath: () =>
    client.get('/recommendations/discrete-math').then((res) => res.data),
  getAnalytics: () =>
    client.get('/analytics').then((res) => res.data),
};
