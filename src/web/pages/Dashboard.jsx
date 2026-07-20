import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getOverview } from '../api.js'
import { AppShell } from '../components/AppShell.jsx'
import { RunCard } from '../components/RunCard.jsx'
import { Status } from '../components/Status.jsx'
import { Timeline } from '../components/Timeline.jsx'
import { useAppStore } from '../store.js'

function dateLabel (value) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

function shiftDay (day, amount) {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function Dashboard () {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const selectedDay = useAppStore(state => state.selectedDay)
  const setSelectedDay = useAppStore(state => state.setSelectedDay)
  const setOverview = useAppStore(state => state.setOverview)
  const day = params.day || selectedDay
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState(null)
  const selectedSlot = searchParams.get('slot')

  useEffect(() => { if (params.day) setSelectedDay(params.day) }, [params.day, setSelectedDay])
  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setData(null)
    try {
      const result = await getOverview(day)
      setData(result)
      setOverview(day, result)
      setError('')
      setLastSyncedAt(new Date())
    } catch (cause) {
      setError(cause.message)
    }
  }, [day, setOverview])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!data?.active.length) return
    const timer = window.setInterval(() => load({ quiet: true }), 15000)
    return () => window.clearInterval(timer)
  }, [data?.active.length, load])

  const stats = useMemo(() => ({ active: data?.active.length || 0, attention: data?.attention.length || 0, completed: data?.completed.length || 0 }), [data])
  const currentRun = data?.active[0]
  const currentEvents = useMemo(() => data?.timeline.filter(event => event.run_id === currentRun?.id) || [], [currentRun?.id, data?.timeline])
  const latestSignal = currentEvents[0]
  const nextSignal = currentEvents.find(event => event.next_action) || latestSignal
  const actions = <div className='flex items-center gap-2'><Link to={`/days/${shiftDay(day, -1)}`} className='rounded border border-olive-300 px-2.5 py-1.5 font-mono text-xs text-olive-700 hover:bg-olive-100'>←</Link><Link to={`/days/${shiftDay(day, 1)}`} className='rounded border border-olive-300 px-2.5 py-1.5 font-mono text-xs text-olive-700 hover:bg-olive-100'>→</Link></div>

  return (
    <AppShell eyebrow='Operations / daily view' title={dateLabel(day)} actions={actions}>
      {error && <div className='mb-4 border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800'>{error}</div>}
      {!data && <Loading />}
      {data && (
        <>
          {currentRun && <CurrentFocus run={currentRun} latestSignal={latestSignal} nextSignal={nextSignal} additionalRuns={data.active.slice(1)} lastSyncedAt={lastSyncedAt} />}
          {stats.attention > 0 && <RunList title='Needs attention' runs={data.attention} empty='' />}
          <section className='mt-5 border border-olive-200 bg-white/50'>
            <div className='flex items-center justify-between border-b border-olive-200 px-4 py-3'><div><h2 className='font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-700'>{selectedSlot === null ? 'Reported work' : `${slotName(Number(selectedSlot))} events`}</h2><p className='mt-1 text-[11px] text-olive-500'>{currentRun ? 'The full record stays below the current task.' : 'No task is currently in motion.'}</p></div><span className='font-mono text-[10px] uppercase tracking-wider text-olive-500'>{data.timeline.length} events</span></div>
            <Timeline events={selectedSlot === null ? data.timeline : data.timeline.filter(event => eventSlot(event) === Number(selectedSlot))} />
          </section>
          {stats.completed > 0 && <section className='mt-5'><div className='mb-3 flex items-center justify-between'><h2 className='font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-700'>Finished today</h2><span className='font-mono text-[10px] text-olive-500'>{stats.completed} run{stats.completed === 1 ? '' : 's'}</span></div><div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>{data.completed.map(run => <RunCard key={run.id} run={run} />)}</div></section>}
        </>
      )}
    </AppShell>
  )
}

function CurrentFocus ({ run, latestSignal, nextSignal, additionalRuns, lastSyncedAt }) {
  return (
    <section className='border border-olive-300 bg-white shadow-[0_12px_28px_rgba(60,70,35,0.06)]'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-olive-200 px-4 py-3'><div className='flex items-center gap-3'><p className='font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-olive-700'>In motion</p><Status value={run.status} /></div><p className='font-mono text-[10px] text-olive-500'>{lastSyncedAt ? `live · checked ${timeSince(lastSyncedAt)}` : 'loading live status'}</p></div>
      <div className='grid divide-y divide-olive-200 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)] lg:divide-x lg:divide-y-0'>
        <div className='p-4 md:p-5'><p className='font-mono text-[10px] uppercase tracking-[0.14em] text-olive-600'>{run.project_name} / {run.agent_name}</p><h2 className='mt-3 max-w-3xl font-display text-xl leading-8 tracking-[-0.035em] text-olive-950 md:text-2xl'>{run.goal}</h2><div className='mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[10px] text-olive-600'><span>{run.event_count} reports</span><span>last signal {timeSince(new Date(run.last_event_at))}</span>{additionalRuns.length > 0 && <span>+{additionalRuns.length} more running</span>}</div><Link to={`/runs/${encodeURIComponent(run.id)}`} className='mt-5 inline-flex rounded border border-olive-300 px-3 py-2 text-xs text-olive-800 transition hover:border-olive-500 hover:bg-olive-100'>Open complete trace →</Link></div>
        <div className='grid divide-y divide-olive-200'><Signal label='Latest signal' signal={latestSignal} /><Signal label='Next action' signal={nextSignal} next /></div>
      </div>
    </section>
  )
}

function Signal ({ label, signal, next = false }) {
  const text = next ? signal?.next_action : signal?.summary
  return <div className='p-4'><p className='font-mono text-[10px] uppercase tracking-[0.14em] text-olive-600'>{label}</p>{signal ? <><p className='mt-2 text-xs font-medium text-olive-950'>{next ? text || 'No next action reported yet.' : signal.title}</p>{!next && <p className='mt-1.5 line-clamp-3 text-xs leading-5 text-olive-700'>{text}</p>}</> : <p className='mt-2 text-xs text-olive-500'>Waiting for the first report.</p>}</div>
}

function timeSince (value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  return `${Math.floor(seconds / 3600)}h ago`
}

function eventSlot (event) {
  const time = new Date(event.occurred_at)
  return time.getHours() * 6 + Math.floor(time.getMinutes() / 10)
}

function slotName (slot) {
  const hour = Math.floor(slot / 6).toString().padStart(2, '0')
  const minute = slot % 6 * 10
  return `${hour}:${minute.toString().padStart(2, '0')}`
}

function RunList ({ title, runs, empty }) {
  return <section className='border border-olive-200 bg-white/50'><h2 className='border-b border-olive-200 px-3 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-olive-700'>{title}</h2><div className='space-y-2 p-2'>{runs.length ? runs.map(run => <RunCard key={run.id} run={run} />) : <p className='px-2 py-5 text-xs text-olive-500'>{empty}</p>}</div></section>
}

function Loading () {
  return <div className='mt-5 space-y-3 animate-pulse'><div className='h-20 bg-olive-100' /><div className='h-48 bg-olive-100' /></div>
}
