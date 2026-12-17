// Asset catalogue against the FastAPI backend.

import api, { extractError } from './api'

export const assetService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.category) params.category = filters.category
      if (filters.department) params.department = filters.department
      if (filters.building) params.building = filters.building
      if (filters.status) params.status = filters.status
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/assets', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getById(id) {
    try {
      const { data } = await api.get(`/assets/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getByCode(code) {
    try {
      const { data } = await api.get(`/assets/code/${encodeURIComponent(code)}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const { data } = await api.post('/assets', payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async update(id, payload) {
    try {
      const { data } = await api.put(`/assets/${id}`, payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async remove(id) {
    try {
      const { data } = await api.delete(`/assets/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
