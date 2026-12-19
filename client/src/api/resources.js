import { streamEvents } from '../lib/sse.js';
import { http } from './http.js';

// One function per endpoint the dashboard uses. Each returns the payload the screen needs.

export const authApi = {
  /** The logged-in user, or null when there's no valid session (not an error for the UI). */
  async me() {
    try {
      return (await http.get('/auth/me')).user;
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  },
  signup: async (body) => (await http.post('/auth/signup', body)).user,
  login: async (body) => (await http.post('/auth/login', body)).user,
  logout: () => http.post('/auth/logout'),
  updateProfile: async (body) => (await http.patch('/auth/me', body)).user,
  changePassword: async (body) => (await http.post('/auth/password', body)).user,
  deleteAccount: (body) => http.delete('/auth/me', body),
};

export const botsApi = {
  list: async () => (await http.get('/bots')).bots,
  get: async (botId) => (await http.get(`/bots/${botId}`)).bot,
  create: async (body) => (await http.post('/bots', body)).bot,
  update: async (botId, body) => (await http.patch(`/bots/${botId}`, body)).bot,
  remove: (botId) => http.delete(`/bots/${botId}`),
  rotateKey: async (botId) => (await http.post(`/bots/${botId}/rotate-key`)).bot,
};

export const documentsApi = {
  list: async (botId) => (await http.get(`/bots/${botId}/documents`)).documents,
  upload: async (botId, file) => {
    const form = new FormData();
    form.append('file', file);
    return (await http.post(`/bots/${botId}/documents`, form)).document;
  },
  paste: async (botId, body) => (await http.post(`/bots/${botId}/documents/text`, body)).document,
  remove: (botId, documentId) => http.delete(`/bots/${botId}/documents/${documentId}`),
};

export const inboxApi = {
  conversations: (botId, page = 1) => http.get(`/bots/${botId}/conversations?page=${page}`),
  transcript: (botId, conversationId) => http.get(`/bots/${botId}/conversations/${conversationId}`),
  unanswered: async (botId, status) =>
    (await http.get(`/bots/${botId}/unanswered${status ? `?status=${status}` : ''}`)).questions,
  updateUnanswered: (botId, questionId, body) =>
    http.patch(`/bots/${botId}/unanswered/${questionId}`, body),
  handoffs: async (botId) => (await http.get(`/bots/${botId}/handoffs`)).handoffs,
  updateHandoff: async (botId, handoffId, status) =>
    (await http.patch(`/bots/${botId}/handoffs/${handoffId}`, { status })).handoff,
  feedback: async (botId) => (await http.get(`/bots/${botId}/feedback`)).feedback,
};

export const statsApi = {
  get: (botId, range) => http.get(`/bots/${botId}/stats?range=${range}`),
};

export const playgroundApi = {
  ask: (botId, body, { signal, onEvent }) =>
    streamEvents(`/bots/${botId}/playground/chat`, { body, signal, onEvent }),
};
