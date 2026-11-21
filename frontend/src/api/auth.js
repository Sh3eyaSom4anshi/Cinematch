import client from './client';

export const authApi = {
  register: (name, email, password) =>
    client.post('/auth/register', { name, email, password }).then((res) => res.data),
  login: (email, password) =>
    client.post('/auth/login', { email, password }).then((res) => res.data),
  logout: () => client.post('/auth/logout').then((res) => res.data),
  getMe: () => client.get('/auth/me').then((res) => res.data),
  getProfile: () => client.get('/profile').then((res) => res.data),
  getProfileStats: () => client.get('/profile/stats').then((res) => res.data),
};
