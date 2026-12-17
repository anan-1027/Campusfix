// Departments + rooms against the FastAPI backend.

import api, { extractError } from './api'

export const departmentService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.status) params.status = filters.status
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/departments', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const { data } = await api.post('/departments', payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async update(id, payload) {
    try {
      const { data } = await api.put(`/departments/${id}`, payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async remove(id) {
    try {
      const { data } = await api.delete(`/departments/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}

export const roomService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.buildingId) params.buildingId = filters.buildingId
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/rooms', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const { data } = await api.post('/rooms', payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async update(id, payload) {
    try {
      const { data } = await api.put(`/rooms/${id}`, payload)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async remove(id) {
    try {
      const { data } = await api.delete(`/rooms/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
