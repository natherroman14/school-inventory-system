
import dotenv from 'dotenv'

dotenv.config()

function normalizeOrigins(value) {
  const origins = String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  // Common local dev ports to avoid CORS "network error" when frontend port differs.
  for (const origin of ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']) {
    if (!origins.includes(origin)) origins.push(origin)
  }
  return origins
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientOrigins: normalizeOrigins(process.env.CLIENT_ORIGIN || 'http://localhost:5173'),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 900000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 8),
}

export function assertProductionConfig() {
  if (!config.mongoUri) throw new Error('MONGODB_URI is required')
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long')
  }
}
