import api from './api.js';

export const authService = {
  getMe: () => api.get('/api/auth/me'),
  logout: () => api.post('/api/auth/logout'),
  getGoogleLoginUrl: () => `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/auth/google`,
};

export const campaignService = {
  create: (data) => api.post('/api/campaigns', data),
  list: (params) => api.get('/api/campaigns', { params }),
  getById: (id) => api.get(`/api/campaigns/${id}`),
  reschedule: (id, data) => api.put(`/api/campaigns/${id}/reschedule`, data),
};

export const emailService = {
  list: (params) => api.get('/api/emails', { params }),
  getById: (id) => api.get(`/api/emails/${id}`),
  search: (params) => api.get('/api/emails/search', { params }),
  getStats: () => api.get('/api/emails/stats'),
};

export const senderService = {
  list: () => api.get('/api/senders'),
  create: (data) => api.post('/api/senders', data),
  getById: (id) => api.get(`/api/senders/${id}`),
  delete: (id) => api.delete(`/api/senders/${id}`),
};

export const slackService = {
  getStatus: () => api.get('/api/slack/status'),
  connect: () => api.get('/api/slack/connect'),
  disconnect: () => api.post('/api/slack/disconnect'),
};

export const healthService = {
  check: () => api.get('/api/health'),
};

export const queueService = {
  getStats: () => api.get('/api/queue/stats'),
  pause: () => api.post('/api/queue/pause'),
  resume: () => api.post('/api/queue/resume'),
};
