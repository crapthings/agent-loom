export function json (data, init = {}) {
  return Response.json(data, {
    ...init,
    headers: {
      'cache-control': 'no-store',
      ...(init.headers || {})
    }
  })
}

export function error (status, message) {
  return json({ error: { message } }, { status })
}

export function getCookie (request, name) {
  const value = request.headers.get('cookie') || ''
  const part = value.split(';').map(item => item.trim()).find(item => item.startsWith(`${name}=`))
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null
}

export function getBearerToken (request) {
  const value = request.headers.get('authorization') || ''
  const match = value.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] : null
}

export function requireJson (request) {
  const contentType = request.headers.get('content-type') || ''
  return contentType.includes('application/json')
}
