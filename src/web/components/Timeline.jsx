import { Link } from 'react-router-dom'
import { EventIcon, Status } from './Status.jsx'

function displayTime (value) {
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
}

export function Timeline ({ events, showRun = true }) {
  if (!events.length) return <div className='border border-dashed border-olive-300 px-4 py-8 text-center text-xs text-olive-500'>No reported activity yet.</div>
  return (
    <div className='divide-y divide-olive-200 border-y border-olive-200'>
      {events.map(event => (
        <article key={event.id} className='grid grid-cols-[48px_28px_minmax(0,1fr)_auto] gap-3 px-3 py-3 transition hover:bg-olive-100/50 md:px-4'>
          <time className='pt-1 font-mono text-[10px] text-olive-500'>{displayTime(event.occurred_at)}</time>
          <div className='pt-0.5'><EventIcon type={event.type} /></div>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'><h3 className='text-[13px] font-medium text-olive-950'>{event.title}</h3>{showRun && <Link className='font-mono text-[10px] uppercase tracking-wider text-olive-600 hover:text-olive-900' to={`/runs/${encodeURIComponent(event.run_id)}`}>{event.project_name} / {event.agent_name}</Link>}</div>
            <p className='mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-olive-700'>{event.summary}</p>
            {event.next_action && <p className='mt-1.5 font-mono text-[10px] text-olive-600'>NEXT · {event.next_action}</p>}
            {event.artifacts?.length > 0 && <div className='mt-2 flex flex-wrap gap-2'>{event.artifacts.map(item => <a key={item.url} href={item.url} target='_blank' rel='noreferrer' className='font-mono text-[10px] text-olive-700 hover:text-olive-950'>↗ {item.label}</a>)}</div>}
          </div>
          <div className='pt-0.5'><Status value={event.status} /></div>
        </article>
      ))}
    </div>
  )
}
