// Complaint queries against the FastAPI backend.

import api, { extractError } from './api'

const asParam = (value) => (Array.isArray(value) ? value.join(',') : value)

// Data-URL images go through the backend upload endpoint (S3 in the cloud,
// local disk in development) so the DB only stores a URL.
const uploadIfDataUrl = async (value) => {
  if (!value || typeof value !== 'string' || !value.startsWith('data:')) return value
  const { data } = await api.post('/upload', { dataUrl: value })
  return data.url
}

export const complaintService = {
  async list(filters = {}) {
    try {
      const params = {}
      if (filters.userId) params.userId = filters.userId
      if (filters.departmentId) params.departmentId = filters.departmentId
      if (filters.technicianId) params.technicianId = filters.technicianId
      if (filters.status?.length) params.status = asParam(filters.status)
      if (filters.priority?.length) params.priority = asParam(filters.priority)
      if (filters.category) params.category = filters.category
      if (filters.building) params.building = filters.building
      if (filters.assetId) params.assetId = filters.assetId
      if (filters.search) params.search = filters.search
      const { data } = await api.get('/complaints', { params })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async getById(id) {
    try {
      const { data } = await api.get(`/complaints/${id}`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async create(payload) {
    try {
      const body = {
        assetId: payload.assetId,
        asset: payload.asset,
        assetCode: payload.assetCode,
        building: payload.building,
        buildingId: payload.buildingId,
        room: payload.room,
        department: payload.department,
        departmentId: payload.departmentId,
        category: payload.category,
        title: payload.title,
        description: payload.description,
        priority: payload.priority,
        image: await uploadIfDataUrl(payload.image),
      }
      const { data } = await api.post('/complaints', body)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async assign(id, { technicianId, technicianName, priority }) {
    try {
      const { data } = await api.post(`/complaints/${id}/assign`, {
        technicianId,
        technicianName,
        priority,
      })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async updateStatus(id, { status, notes, repairImage }) {
    try {
      const { data } = await api.post(`/complaints/${id}/status`, {
        status,
        notes,
        repairImage: await uploadIfDataUrl(repairImage),
      })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async emailDraft(id) {
    try {
      const { data } = await api.get(`/complaints/${id}/email/draft`)
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async emailSend(id, { to, subject, body }) {
    try {
      const { data } = await api.post(`/complaints/${id}/email/send`, { to, subject, body })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async confirmResolution(id, { confirmed }) {
    try {
      const { data } = await api.post(`/complaints/${id}/confirm`, { confirmed })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async addComment(id, { text }) {
    try {
      const { data } = await api.post(`/complaints/${id}/comments`, { text })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },
}
