const eventTypes = new Set(['checkpoint', 'decision', 'obstacle', 'artifact'])
const statuses = new Set(['running', 'waiting', 'blocked', 'completed', 'failed'])

function cleanText (value, name, { required = false, max = 8000 } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new Error(`${name} is required`)
    return null
  }
  if (typeof value !== 'string') throw new Error(`${name} must be a string`)
  const text = value.trim()
  if (!text && required) throw new Error(`${name} is required`)
  if (text.length > max) throw new Error(`${name} is too long`)
  return text || null
}

export function identifier (value, name) {
  const text = cleanText(value, name, { required: true, max: 128 })
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(text)) throw new Error(`${name} must use letters, numbers, dot, underscore, colon, or hyphen`)
  return text
}

export function optionalStatus (value, fallback = 'running') {
  if (value === undefined || value === null) return fallback
  if (!statuses.has(value)) throw new Error('status is invalid')
  return value
}

export function artifacts (value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 20) throw new Error('artifacts must be an array with at most 20 entries')
  return value.map((item, index) => {
    if (!item || typeof item !== 'object') throw new Error(`artifacts[${index}] must be an object`)
    return {
      label: cleanText(item.label, `artifacts[${index}].label`, { required: true, max: 200 }),
      url: cleanText(item.url, `artifacts[${index}].url`, { required: true, max: 2000 })
    }
  })
}

export function metadata (value) {
  if (value === undefined || value === null) return {}
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('metadata must be an object')
  const serialized = JSON.stringify(value)
  if (serialized.length > 4000) throw new Error('metadata is too large')
  return value
}

export function progress (value) {
  if (value === undefined || value === null) return null
  if (!value || typeof value !== 'object') throw new Error('progress must be an object')
  const current = Number(value.current)
  const total = Number(value.total)
  if (!Number.isInteger(current) || !Number.isInteger(total) || current < 0 || total < current) throw new Error('progress current and total must be valid integers')
  return { current, total, unit: cleanText(value.unit, 'progress.unit', { max: 60 }) }
}

export function startInput (input) {
  return {
    runId: identifier(input.runId, 'runId'),
    projectId: identifier(input.projectId || 'default', 'projectId'),
    projectName: cleanText(input.projectName || 'Default project', 'projectName', { required: true, max: 200 }),
    agentId: identifier(input.agentId || 'codex', 'agentId'),
    agentName: cleanText(input.agentName || 'Codex', 'agentName', { required: true, max: 200 }),
    goal: cleanText(input.goal, 'goal', { required: true }),
    plan: cleanText(input.plan, 'plan'),
    metadata: metadata(input.metadata)
  }
}

export function reportInput (input) {
  const type = cleanText(input.type, 'type', { required: true, max: 40 })
  if (!eventTypes.has(type)) throw new Error('type is invalid')
  return {
    runId: identifier(input.runId, 'runId'),
    type,
    title: cleanText(input.title, 'title', { required: true, max: 300 }),
    summary: cleanText(input.summary, 'summary', { required: true }),
    status: optionalStatus(input.status),
    progress: progress(input.progress),
    nextAction: cleanText(input.nextAction, 'nextAction', { max: 1000 }),
    artifacts: artifacts(input.artifacts),
    metadata: metadata(input.metadata)
  }
}

export function finishInput (input) {
  const status = optionalStatus(input.status, 'completed')
  if (!['completed', 'failed'].includes(status)) throw new Error('finish status must be completed or failed')
  return {
    runId: identifier(input.runId, 'runId'),
    status,
    summary: cleanText(input.summary, 'summary', { required: true }),
    verification: cleanText(input.verification, 'verification', { max: 4000 }),
    artifacts: artifacts(input.artifacts),
    metadata: metadata(input.metadata)
  }
}
