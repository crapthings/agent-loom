import { getBearerToken, getCookie } from './http.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const sessionLifetimeSeconds = 60 * 60 * 24 * 14

function toBase64Url (value) {
  const bytes = value instanceof Uint8Array ? value : encoder.encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64Url (value) {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - value.length % 4) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

async function sign (value, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)))
}

function sameBytes (left, right) {
  if (left.length !== right.length) return false
  let result = 0
  for (let index = 0; index < left.length; index++) result |= left[index] ^ right[index]
  return result === 0
}

export async function createDashboardSession (env) {
  const payload = toBase64Url(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + sessionLifetimeSeconds }))
  const signature = toBase64Url(await sign(payload, env.DASHBOARD_SESSION_SECRET))
  return `${payload}.${signature}`
}

export async function hasDashboardSession (request, env) {
  const token = getCookie(request, 'loomscope_session')
  if (!token || !env.DASHBOARD_SESSION_SECRET) return false

  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  try {
    const expected = await sign(payload, env.DASHBOARD_SESSION_SECRET)
    if (!sameBytes(expected, fromBase64Url(signature))) return false
    const claims = JSON.parse(decoder.decode(fromBase64Url(payload)))
    return Number.isInteger(claims.exp) && claims.exp > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

export function hasWriteToken (request, env) {
  const token = getBearerToken(request)
  return safeStringEqual(token, env.MCP_WRITE_TOKEN)
}

export function isDashboardConfigured (env) {
  return Boolean(env.DASHBOARD_PASSWORD && env.DASHBOARD_SESSION_SECRET)
}

export function safeStringEqual (left, right) {
  if (!left || !right || left.length !== right.length) return false
  return sameBytes(encoder.encode(left), encoder.encode(right))
}

export function sessionCookie (value) {
  return `loomscope_session=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${sessionLifetimeSeconds}`
}

export const clearSessionCookie = 'loomscope_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
