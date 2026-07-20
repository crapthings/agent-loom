import assert from 'node:assert/strict'
import test from 'node:test'
import { createDashboardSession, hasDashboardSession, hasWriteToken, isDashboardConfigured, safeStringEqual } from '../src/worker/auth.js'

const env = {
  DASHBOARD_PASSWORD: 'test-dashboard-password',
  DASHBOARD_SESSION_SECRET: 'test-session-secret-that-is-long-enough',
  MCP_WRITE_TOKEN: 'test-write-token-that-is-long-enough'
}

test('dashboard sessions are signed and expire-aware', async () => {
  const session = await createDashboardSession(env)
  const request = new Request('https://loomscope.example/api/session', { headers: { cookie: `loomscope_session=${session}` } })
  assert.equal(await hasDashboardSession(request, env), true)

  const tampered = new Request('https://loomscope.example/api/session', { headers: { cookie: `loomscope_session=${session}x` } })
  assert.equal(await hasDashboardSession(tampered, env), false)
})

test('malformed dashboard sessions are rejected without throwing', async () => {
  const request = new Request('https://loomscope.example/api/session', { headers: { cookie: 'loomscope_session=not-a-valid-session' } })
  assert.equal(await hasDashboardSession(request, env), false)
})

test('MCP writes require the exact bearer token', () => {
  assert.equal(hasWriteToken(new Request('https://loomscope.example/mcp', { headers: { authorization: `Bearer ${env.MCP_WRITE_TOKEN}` } }), env), true)
  assert.equal(hasWriteToken(new Request('https://loomscope.example/mcp', { headers: { authorization: 'Bearer wrong-token' } }), env), false)
  assert.equal(safeStringEqual('same', 'same'), true)
  assert.equal(safeStringEqual('same', 'different'), false)
})

test('dashboard configuration requires both independent secrets', () => {
  assert.equal(isDashboardConfigured(env), true)
  assert.equal(isDashboardConfigured({ DASHBOARD_PASSWORD: 'password' }), false)
})
