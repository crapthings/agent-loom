import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getRun } from '../api.js'
import { AppShell } from '../components/AppShell.jsx'
import { Status } from '../components/Status.jsx'
import { Timeline } from '../components/Timeline.jsx'

export function RunDetail () {
  const { runId } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { getRun(runId).then(setData).catch(cause => setError(cause.message)) }, [runId])

  if (error) return <AppShell eyebrow='Run' title='Not available'><div className='border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800'>{error}</div></AppShell>
  if (!data) return <AppShell eyebrow='Run' title='Loading run…'><div className='h-60 animate-pulse bg-olive-100' /></AppShell>
  const { run, events } = data
  return (
    <AppShell eyebrow={`${run.project_name} / ${run.agent_name}`} title={run.goal} actions={<Link to='/' className='rounded border border-olive-300 px-3 py-1.5 text-xs text-olive-700 hover:bg-olive-100'>Back</Link>}>
      <section className='grid border border-olive-200 bg-white/50 md:grid-cols-4'><Info label='Status'><Status value={run.status} /></Info><Info label='Started'>{formatDate(run.started_at)}</Info><Info label='Last update'>{formatDate(run.last_event_at)}</Info><Info label='Reports'>{run.event_count}</Info></section>
      {run.plan && <section className='mt-5 border border-olive-200 bg-white/50 p-4'><p className='font-mono text-[10px] uppercase tracking-[0.14em] text-olive-600'>Plan</p><p className='mt-2 whitespace-pre-wrap text-xs leading-5 text-olive-700'>{run.plan}</p></section>}
      <section className='mt-5 max-w-4xl'><h2 className='mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-700'>Event stream</h2><Timeline events={events} showRun={false} /></section>
    </AppShell>
  )
}

function Info ({ label, children }) {
  return <div className='border-b border-olive-200 p-3 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0'><p className='font-mono text-[10px] uppercase tracking-[0.14em] text-olive-600'>{label}</p><div className='mt-2 text-xs text-olive-950'>{children}</div></div>
}

function formatDate (value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
}
