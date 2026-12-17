// In-app notifications from the backend (filtered by the signed-in role).

import api, { extractError } from './api'

export const notificationService = {
  async list(role) {
    try {
      const { data } = await api.get('/notifications', { params: role ? { role } : {} })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async markAllRead() {
    try {
      const { data } = await api.post('/notifications/read-all')
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
