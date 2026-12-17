// Building catalogue against the FastAPI backend.

import api, { extractError } from './api'

export const buildingService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/buildings', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getById(id) {
    try {
      const { data } = await api.get(`/buildings/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const { data } = await api.post('/buildings', payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async update(id, payload) {
    try {
      const { data } = await api.put(`/buildings/${id}`, payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async remove(id) {
    try {
      const { data } = await api.delete(`/buildings/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
