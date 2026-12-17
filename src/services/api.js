// Central Axios instance. Every service imports this — components never
// build their own HTTP clients or hard-code URLs.

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('campusfix_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    if (status === 401) {
      localStorage.removeItem('campusfix_token')
      localStorage.removeItem('campusfix_user')
    }
    return Promise.reject(error)
  },
)

export function extractError(error) {
  const detail = error?.response?.data?.detail
  if (Array.isArray(detail)) return detail.map((d) => d?.msg || String(d)).join(', ')
  if (detail) return String(detail)
  if (error?.code === 'ECONNABORTED') return 'Request timed out. Is the backend running?'
  if (!error?.response) return 'Cannot reach the CampusFix API. Is the server running on port 8000?'
  return error.message || 'Something went wrong.'
}

export default api
