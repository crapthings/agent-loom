import { clearSessionCookie, createDashboardSession, hasDashboardSession, hasWriteToken, isDashboardConfigured, safeStringEqual, sessionCookie } from './auth.js'
import { error, json, requireJson } from './http.js'
import { handleMcp } from './mcp.js'
import { getOverview, getRun, search } from './store.js'

function today () {
  return new Date().toISOString().slice(0, 10)
}

function validDay (value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value : today()
}

async function dashboardApi (request, env, url) {
  if (!await hasDashboardSession(request, env)) return error(401, 'Sign in required')
  if (request.method !== 'GET') return error(405, 'Method not allowed')
  if (url.pathname === '/api/session') return json({ authenticated: true })
  if (url.pathname === '/api/overview') return json(await getOverview(env.DB, validDay(url.searchParams.get('day'))))
  if (url.pathname.startsWith('/api/runs/')) {
    const detail = await getRun(env.DB, decodeURIComponent(url.pathname.slice('/api/runs/'.length)))
    return detail ? json(detail) : error(404, 'Run not found')
  }
  if (url.pathname === '/api/search') {
    const query = (url.searchParams.get('q') || '').trim()
    return json({ query, runs: query ? await search(env.DB, query) : [] })
  }
  return error(404, 'API route not found')
}

async function login (request, env) {
  if (request.method !== 'POST' || !requireJson(request)) return error(405, 'POST JSON required')
  if (!isDashboardConfigured(env)) return error(503, 'Dashboard authentication is not configured')
  const body = await request.json().catch(() => null)
  if (!body || typeof body.password !== 'string' || !safeStringEqual(body.password, env.DASHBOARD_PASSWORD)) return error(401, 'Incorrect password')
  const session = await createDashboardSession(env)
  return new Response(null, { status: 204, headers: { 'set-cookie': sessionCookie(session), 'cache-control': 'no-store' } })
}

export default {
  async fetch (request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/mcp') {
      if (!hasWriteToken(request, env)) return error(401, 'Valid bearer token required')
      return handleMcp(request, env)
    }
    if (url.pathname === '/api/login') return login(request, env)
    if (url.pathname === '/api/logout') return new Response(null, { status: 204, headers: { 'set-cookie': clearSessionCookie } })
    if (url.pathname.startsWith('/api/')) return dashboardApi(request, env, url)
    return env.ASSETS.fetch(request)
  }
}
