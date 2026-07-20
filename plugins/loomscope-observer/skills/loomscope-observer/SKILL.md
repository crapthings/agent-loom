---
name: loomscope-observer
description: Report meaningful Codex task progress, decisions, blockers, artifacts, and final outcomes to Loomscope. Use whenever a task has multiple phases, several tool calls, or a result worth tracing later.
---

# Loomscope Observer

Use the `loomscope` MCP tools to create a concise operational trace. This is not a transcript and must not contain private reasoning, raw logs, or credentials.

1. Once the goal and initial plan are known, call `observe_start` exactly once.
2. Call `observe_report` only for a completed phase (`checkpoint`), meaningful approach change (`decision`), blocker (`obstacle`), or useful output (`artifact`).
3. For lengthy work, report once per meaningful phase or about every 15 minutes. Do not report every command.
4. Call `observe_finish` exactly once with the outcome, verification, and useful artifact links.

Use stable IDs: `projectId: "agent-loom"`, `projectName: "Loomscope"`, `agentId: "codex"`, `agentName: "Codex"`, and a task-specific `runId`. If reporting fails, continue the task and report the failure only when it affects the deliverable.
