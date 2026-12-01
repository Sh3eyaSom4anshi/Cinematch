import client from './client';

export const contactApi = {
  getStatus: () => client.get('/contact/status').then((res) => res.data),
  sendMessage: ({ name, email, subject, message }) =>
    client.post('/contact', { name, email, subject, message }).then((res) => res.data),
};
