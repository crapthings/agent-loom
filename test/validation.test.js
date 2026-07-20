import assert from 'node:assert/strict'
import test from 'node:test'
import { finishInput, reportInput, startInput } from '../src/worker/validation.js'

test('start input supplies safe defaults and preserves a meaningful plan', () => {
  const input = startInput({ runId: 'loomscope-20260720-01', goal: 'Verify an observer run', plan: 'Record and inspect the task.' })
  assert.equal(input.projectId, 'default')
  assert.equal(input.agentId, 'codex')
  assert.equal(input.plan, 'Record and inspect the task.')
})

test('reports accept structured progress and artifacts', () => {
  const input = reportInput({
    runId: 'loomscope-20260720-01',
    type: 'checkpoint',
    title: 'Schema verified',
    summary: 'The migration was applied.',
    progress: { current: 1, total: 2, unit: 'checks' },
    artifacts: [{ label: 'Migration', url: 'https://example.test/migration' }]
  })
  assert.deepEqual(input.progress, { current: 1, total: 2, unit: 'checks' })
  assert.equal(input.artifacts.length, 1)
})

test('reports reject invalid IDs, statuses, and impossible progress', () => {
  assert.throws(() => reportInput({ runId: 'contains spaces', type: 'checkpoint', title: 'Title', summary: 'Summary' }), /runId/)
  assert.throws(() => reportInput({ runId: 'valid-run', type: 'checkpoint', title: 'Title', summary: 'Summary', status: 'unknown' }), /status/)
  assert.throws(() => reportInput({ runId: 'valid-run', type: 'checkpoint', title: 'Title', summary: 'Summary', progress: { current: 3, total: 2 } }), /progress/)
})

test('only terminal statuses can finish a run', () => {
  assert.equal(finishInput({ runId: 'valid-run', summary: 'Done' }).status, 'completed')
  assert.throws(() => finishInput({ runId: 'valid-run', summary: 'Not done', status: 'blocked' }), /finish status/)
})
