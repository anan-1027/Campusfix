// Aggregated dashboard statistics from GET /dashboard/*.

import api, { extractError } from './api'

export const dashboardService = {
  async getUserStats(userId) {
    try {
      const { data } = await api.get('/dashboard/user', { params: { userId } })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getManagerStats(departmentId) {
    try {
      const { data } = await api.get('/dashboard/manager', {
        params: departmentId ? { departmentId } : {},
      })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getTechnicianStats(technicianId) {
    try {
      const { data } = await api.get('/dashboard/technician', {
        params: technicianId ? { technicianId } : {},
      })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getAdminStats() {
    try {
      const { data } = await api.get('/dashboard/admin')
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
