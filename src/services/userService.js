// User directory against the FastAPI backend.

import api, { extractError } from './api'

export const userService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.role) params.role = filters.role
      if (filters.department) params.department = filters.department
      if (filters.departmentId) params.departmentId = filters.departmentId
      if (filters.status) params.status = filters.status
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/users', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const { data } = await api.post('/users', payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async update(id, payload) {
    try {
      const { data } = await api.put(`/users/${id}`, payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async toggleStatus(id) {
    try {
      const { data } = await api.post(`/users/${id}/toggle-status`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
