import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

export const documentApi = {
  upload: (file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    })
  },

  list: (skip = 0, limit = 20) =>
    api.get('/documents', { params: { skip, limit } }),

  get: (id) =>
    api.get(`/documents/${id}`),

  getPages: (documentId) =>
    api.get(`/documents/${documentId}/pages`),

  getPage: (documentId, pageNumber) =>
    api.get(`/documents/${documentId}/pages/${pageNumber}`),

  getPageImage: (pageId) =>
    `/api/documents/pages/${pageId}/image`,

  delete: (id) =>
    api.delete(`/documents/${id}`),
}

export const userApi = {
  create: (userData) =>
    api.post('/users', userData),

  list: (skip = 0, limit = 50) =>
    api.get('/users', { params: { skip, limit } }),

  get: (id) =>
    api.get(`/users/${id}`),

  update: (id, userData) =>
    api.put(`/users/${id}`, userData),
}

export const proofreadingApi = {
  getPageText: (pageId) =>
    api.get(`/proofreading/pages/${pageId}/text`),

  updateText: (pageId, charIndex, newChar, userId) =>
    api.put(`/proofreading/pages/${pageId}/text`, null, {
      params: { char_index: charIndex, new_char: newChar, user_id: userId },
    }),

  updatePunctuation: (pageId, charIndex, punctuation, position, userId) =>
    api.put(`/proofreading/pages/${pageId}/punctuation`, null, {
      params: {
        char_index: charIndex,
        punctuation: punctuation || '',
        position,
        user_id: userId,
      },
    }),

  getHistory: (pageId, skip = 0, limit = 50) =>
    api.get(`/proofreading/pages/${pageId}/history`, {
      params: { skip, limit },
    }),

  createProofreading: (pageId, data, userId) =>
    api.post(`/proofreading/pages/${pageId}/proofreading`, data, {
      params: { user_id: userId },
    }),

  getUserProofreadings: (userId, skip = 0, limit = 50) =>
    api.get(`/proofreading/users/${userId}/proofreadings`, {
      params: { skip, limit },
    }),

  getPageConfidence: (pageId) =>
    api.get(`/proofreading/pages/${pageId}/confidence`),

  getCharCandidates: (pageId, charIndex) =>
    api.get(`/proofreading/pages/${pageId}/candidates/${charIndex}`),
}

export default api
