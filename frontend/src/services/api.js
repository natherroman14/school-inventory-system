import axios from 'axios'

const TOKEN_KEY = 'essu_inventory_token'
const RETRY_DELAYS = [1000, 2000, 4000, 8000, 8000, 8000]
const RETRYABLE_STATUSES = new Set([502, 503, 504])

function normalizeUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

function resolveDefaultApi() {
  if (import.meta.env.DEV) return '/api'
  const configured = normalizeUrl(import.meta.env.VITE_API_BASE_URL)
  if (configured) return configured
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const isLocalHost = host === 'localhost' || host === '127.0.0.1'
    if (!isLocalHost) return `${window.location.origin}/api`
  }
  return '/api'
}

const DEFAULT_API = resolveDefaultApi()
let baseURL = DEFAULT_API
let configRequest = null
let online = true

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

const client = axios.create({ baseURL, timeout: 20000 })

function setOnline(value) {
  if (online === value) return
  online = value
}

export async function configureApi(force = false) {
  if (import.meta.env.DEV) return
  if (configRequest && !force) return configRequest
  configRequest = (async () => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}config.json?t=${Date.now()}`, { cache: 'no-store' })
      if (!response.ok) return
      const config = await response.json()
      const apiUrl = normalizeUrl(config.VITE_API_BASE_URL)
      if (apiUrl) {
        baseURL = apiUrl
        client.defaults.baseURL = baseURL
      }
    } catch {
      // Keep the baked-in API URL (env/default) when runtime config is unavailable.
    }
  })().finally(() => {
    configRequest = null
  })
  return configRequest
}

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => {
    setOnline(true)
    return response
  },
  async (error) => {
    const status = error.response?.status
    const config = error.config
    const isNetworkError = !error.response && error.code !== 'ERR_CANCELED'
    const isRetryable = isNetworkError || RETRYABLE_STATUSES.has(status)
    const attempt = config?._retryAttempt || 0

    if (isRetryable && config && attempt < RETRY_DELAYS.length) {
      config._retryAttempt = attempt + 1
      if (isNetworkError) setOnline(false)
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[attempt]))
      await configureApi(true)
      return client(config)
    }

    if (isNetworkError) setOnline(false)
    else setOnline(true)

    if (status === 401 && !String(config?.url || '').includes('/auth/login')) {
      clearToken()
      window.dispatchEvent(new CustomEvent('auth:expired'))
    }

    const serverMessage = error.response?.data?.error?.message
    const networkMessage = 'Cannot reach the server. It may be starting up or temporarily offline. Please try again in a moment.'
    const retryableMessage = 'The server is temporarily unavailable. Please try again in a moment.'
    const message =
      serverMessage ||
      (RETRYABLE_STATUSES.has(status) ? retryableMessage : null) ||
      (error.response ? error.message : networkMessage) ||
      'Unable to complete the request'
    return Promise.reject(new Error(message))
  },
)

export const http = {
  get: (url, params) => client.get(url, { params }).then((response) => response.data),
  post: (url, body) => client.post(url, body).then((response) => response.data),
  put: (url, body) => client.put(url, body).then((response) => response.data),
  patch: (url, body) => client.patch(url, body || {}).then((response) => response.data),
  delete: (url) => client.delete(url).then((response) => response.data),
}

export default client
