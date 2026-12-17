// Authentication against the FastAPI backend (API mode).

import api, { extractError } from './api'

function buildSession(body) {
  return { token: body.token, user: body.user }
}

export const authService = {
  async login({ email, password }) {
    try {
      const { data } = await api.post('/auth/login', { email, password })
      return buildSession(data)
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async register(payload) {
    try {
      const { data } = await api.post('/auth/register', {
        name: payload.name,
        email: payload.email,
        password: payload.password,
        userType: payload.userType,
        department: payload.department,
        phone: payload.phone,
      })
      return buildSession(data)
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async forgotPassword(email) {
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  async resetPassword({ token, password }) {
    try {
      const { data } = await api.post('/auth/reset-password', { token, password })
      return data
    } catch (err) {
      throw new Error(extractError(err))
    }
  },

  logout() {
    localStorage.removeItem('campusfix_token')
    localStorage.removeItem('campusfix_user')
  },

  restore() {
    try {
      const raw = localStorage.getItem('campusfix_user')
      const token = localStorage.getItem('campusfix_token')
      if (raw && token) return { user: JSON.parse(raw), token }
    } catch {
      // corrupted storage – ignore
    }
    return null
  },

  persist(session) {
    if (!session) return
    localStorage.setItem('campusfix_token', session.token)
    localStorage.setItem('campusfix_user', JSON.stringify(session.user))
  },
}
