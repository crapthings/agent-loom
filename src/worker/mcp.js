import { error, json, requireJson } from './http.js'
import { addReport, finishRun, startRun } from './store.js'
import { finishInput, reportInput, startInput } from './validation.js'

const tools = [
  {
    name: 'observe_start',
    description: 'Record the start of an agent task. Call once after the initial plan is known.',
    inputSchema: {
      type: 'object',
      required: ['runId', 'goal'],
      properties: { runId: { type: 'string' }, projectId: { type: 'string' }, projectName: { type: 'string' }, agentId: { type: 'string' }, agentName: { type: 'string' }, goal: { type: 'string' }, plan: { type: 'string' }, metadata: { type: 'object' } }
    }
  },
  {
    name: 'observe_report',
    description: 'Record a meaningful checkpoint, decision, obstacle, or artifact. Do not report private reasoning or raw command logs.',
    inputSchema: {
      type: 'object',
      required: ['runId', 'type', 'title', 'summary'],
      properties: { runId: { type: 'string' }, type: { enum: ['checkpoint', 'decision', 'obstacle', 'artifact'] }, title: { type: 'string' }, summary: { type: 'string' }, status: { enum: ['running', 'waiting', 'blocked', 'completed', 'failed'] }, progress: { type: 'object' }, nextAction: { type: 'string' }, artifacts: { type: 'array' }, metadata: { type: 'object' } }
    }
  },
  {
    name: 'observe_finish',
    description: 'Record the final outcome, verification result, and useful artifacts. Call exactly once when the task ends.',
    inputSchema: {
      type: 'object',
      required: ['runId', 'summary'],
      properties: { runId: { type: 'string' }, status: { enum: ['completed', 'failed'] }, summary: { type: 'string' }, verification: { type: 'string' }, artifacts: { type: 'array' }, metadata: { type: 'object' } }
    }
  }
]

function rpcResult (id, result) {
  return json({ jsonrpc: '2.0', id, result }, { headers: { 'Mcp-Protocol-Version': '2025-06-18' } })
}

function rpcError (id, code, message) {
  return json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }, { headers: { 'Mcp-Protocol-Version': '2025-06-18' } })
}

function toolResponse (value) {
  return { content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value }
}

export async function handleMcp (request, env) {
  if (request.method !== 'POST') return error(405, 'MCP accepts POST requests only')
  if (!requireJson(request)) return error(415, 'Expected application/json')

  let message
  try {
    message = await request.json()
  } catch {
    return rpcError(null, -32700, 'Parse error')
  }
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') return rpcError(message?.id, -32600, 'Invalid Request')

  if (message.method === 'initialize') {
    return rpcResult(message.id, {
      protocolVersion: '2025-06-18',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'Loomscope Observer', version: '0.1.0' },
      instructions: 'Use these tools for concise, decision-useful task updates. Never submit private reasoning, credentials, or raw command logs.'
    })
  }
  if (message.method === 'notifications/initialized') return new Response(null, { status: 202 })
  if (message.method === 'tools/list') return rpcResult(message.id, { tools })
  if (message.method !== 'tools/call') return rpcError(message.id, -32601, 'Method not found')

  try {
    const args = message.params?.arguments || {}
    let result
    if (message.params?.name === 'observe_start') result = await startRun(env.DB, startInput(args))
    else if (message.params?.name === 'observe_report') result = await addReport(env.DB, reportInput(args))
    else if (message.params?.name === 'observe_finish') result = await finishRun(env.DB, finishInput(args))
    else return rpcError(message.id, -32602, 'Unknown tool')
    return rpcResult(message.id, toolResponse(result))
  } catch (cause) {
    return rpcResult(message.id, { content: [{ type: 'text', text: `Loomscope did not record the event: ${cause.message}` }], isError: true })
  }
}
