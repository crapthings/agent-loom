async function request (path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', ...options })
  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error?.message || 'Request failed')
  return data
}

export function getSession () {
  return request('/api/session')
}

export function login (password) {
  return request('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) })
}

export function logout () {
  return request('/api/logout', { method: 'POST' })
}

export function getOverview (day) {
  return request(`/api/overview?day=${encodeURIComponent(day)}`)
}

export function getRun (runId) {
  return request(`/api/runs/${encodeURIComponent(runId)}`)
}

export function searchRuns (query) {
  return request(`/api/search?q=${encodeURIComponent(query)}`)
}
