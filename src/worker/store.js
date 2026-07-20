function id () {
  return crypto.randomUUID()
}

function now () {
  return new Date().toISOString()
}

function parseJson (value, fallback) {
  try {
    return JSON.parse(value || '')
  } catch {
    return fallback
  }
}

function eventRow (row) {
  return {
    ...row,
    artifacts: parseJson(row.artifacts_json, []),
    metadata: parseJson(row.metadata_json, {}),
    progress: row.progress_total === null ? null : { current: row.progress_current, total: row.progress_total, unit: row.progress_unit }
  }
}

function runRow (row) {
  return row && { ...row, metadata: parseJson(row.metadata_json, {}) }
}

export async function startRun (db, input) {
  const time = now()
  const statements = [
    db.prepare('INSERT INTO projects (id, name, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name').bind(input.projectId, input.projectName, time),
    db.prepare('INSERT INTO agents (id, name, last_seen_at, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, last_seen_at = excluded.last_seen_at').bind(input.agentId, input.agentName, time, time),
    db.prepare('INSERT INTO runs (id, project_id, agent_id, goal, plan, status, started_at, last_event_at, event_count, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(input.runId, input.projectId, input.agentId, input.goal, input.plan, 'running', time, time, 1, JSON.stringify(input.metadata)),
    db.prepare('INSERT INTO events (id, run_id, type, title, summary, status, occurred_at, artifacts_json, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id(), input.runId, 'started', 'Task started', input.goal, 'running', time, '[]', JSON.stringify(input.metadata))
  ]
  await db.batch(statements)
  return { runId: input.runId, status: 'running', occurredAt: time }
}

export async function addReport (db, input) {
  const time = now()
  const eventId = id()
  const result = await db.batch([
    db.prepare('INSERT INTO events (id, run_id, type, title, summary, status, occurred_at, progress_current, progress_total, progress_unit, next_action, artifacts_json, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(eventId, input.runId, input.type, input.title, input.summary, input.status, time, input.progress?.current ?? null, input.progress?.total ?? null, input.progress?.unit ?? null, input.nextAction, JSON.stringify(input.artifacts), JSON.stringify(input.metadata)),
    db.prepare('UPDATE runs SET status = ?, last_event_at = ?, event_count = event_count + 1 WHERE id = ?').bind(input.status, time, input.runId),
    db.prepare('UPDATE agents SET last_seen_at = ? WHERE id = (SELECT agent_id FROM runs WHERE id = ?)').bind(time, input.runId)
  ])
  if (result[1].meta.changes !== 1) throw new Error('run not found')
  return { eventId, runId: input.runId, status: input.status, occurredAt: time }
}

export async function finishRun (db, input) {
  const time = now()
  const eventId = id()
  const title = input.status === 'completed' ? 'Task completed' : 'Task failed'
  const summary = input.verification ? `${input.summary}\n\nVerification: ${input.verification}` : input.summary
  const result = await db.batch([
    db.prepare('INSERT INTO events (id, run_id, type, title, summary, status, occurred_at, artifacts_json, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(eventId, input.runId, input.status, title, summary, input.status, time, JSON.stringify(input.artifacts), JSON.stringify(input.metadata)),
    db.prepare('UPDATE runs SET status = ?, final_summary = ?, completed_at = ?, last_event_at = ?, event_count = event_count + 1 WHERE id = ?').bind(input.status, input.summary, time, time, input.runId),
    db.prepare('UPDATE agents SET last_seen_at = ? WHERE id = (SELECT agent_id FROM runs WHERE id = ?)').bind(time, input.runId)
  ])
  if (result[1].meta.changes !== 1) throw new Error('run not found')
  return { eventId, runId: input.runId, status: input.status, occurredAt: time }
}

export async function getOverview (db, day) {
  const start = `${day}T00:00:00.000Z`
  const end = `${day}T23:59:59.999Z`
  const [active, attention, completed, timeline, hours] = await Promise.all([
    db.prepare('SELECT r.*, p.name AS project_name, a.name AS agent_name FROM runs r JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE r.status IN (\'running\', \'waiting\') ORDER BY r.last_event_at DESC LIMIT 12').all(),
    db.prepare('SELECT r.*, p.name AS project_name, a.name AS agent_name FROM runs r JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE r.status IN (\'blocked\', \'failed\') ORDER BY r.last_event_at DESC LIMIT 12').all(),
    db.prepare('SELECT r.*, p.name AS project_name, a.name AS agent_name FROM runs r JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE r.status = \'completed\' AND r.completed_at >= ? AND r.completed_at <= ? ORDER BY r.completed_at DESC LIMIT 12').bind(start, end).all(),
    db.prepare('SELECT e.*, r.goal, p.name AS project_name, a.name AS agent_name FROM events e JOIN runs r ON r.id = e.run_id JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE e.occurred_at >= ? AND e.occurred_at <= ? ORDER BY e.occurred_at DESC LIMIT 80').bind(start, end).all(),
    db.prepare('SELECT substr(occurred_at, 12, 2) AS hour, count(*) AS count FROM events WHERE occurred_at >= ? AND occurred_at <= ? GROUP BY hour ORDER BY hour').bind(start, end).all()
  ])
  return {
    day,
    active: active.results.map(runRow),
    attention: attention.results.map(runRow),
    completed: completed.results.map(runRow),
    timeline: timeline.results.map(eventRow),
    hours: hours.results
  }
}

export async function getRun (db, runId) {
  const run = await db.prepare('SELECT r.*, p.name AS project_name, a.name AS agent_name FROM runs r JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE r.id = ?').bind(runId).first()
  if (!run) return null
  const events = await db.prepare('SELECT * FROM events WHERE run_id = ? ORDER BY occurred_at ASC').bind(runId).all()
  return { run: runRow(run), events: events.results.map(eventRow) }
}

export async function search (db, query) {
  const needle = `%${query.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`
  const rows = await db.prepare("SELECT r.*, p.name AS project_name, a.name AS agent_name FROM runs r JOIN projects p ON p.id = r.project_id JOIN agents a ON a.id = r.agent_id WHERE r.goal LIKE ? ESCAPE '\\' OR r.final_summary LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM events e WHERE e.run_id = r.id AND (e.title LIKE ? ESCAPE '\\' OR e.summary LIKE ? ESCAPE '\\')) ORDER BY r.last_event_at DESC LIMIT 50").bind(needle, needle, needle, needle).all()
  return rows.results.map(runRow)
}
