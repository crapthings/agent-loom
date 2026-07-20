import { Link } from 'react-router-dom'
import { Status } from './Status.jsx'

function relativeTime (date) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000))
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export function RunCard ({ run }) {
  return (
    <Link to={`/runs/${encodeURIComponent(run.id)}`} className='group block border border-olive-200 bg-olive-50 p-3 transition hover:border-olive-400 hover:bg-olive-100/50'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <p className='truncate font-mono text-[9px] uppercase tracking-[0.13em] text-olive-500'>{run.project_name} / {run.agent_name}</p>
          <h3 className='mt-1.5 line-clamp-2 text-xs font-medium leading-5 text-olive-950 group-hover:text-olive-700'>{run.goal}</h3>
        </div>
        <Status value={run.status} />
      </div>
      <div className='mt-3 flex items-center justify-between border-t border-olive-200 pt-2 font-mono text-[9px] uppercase tracking-wider text-olive-500'>
        <span>{run.event_count} events</span><span>{relativeTime(run.last_event_at)}</span>
      </div>
    </Link>
  )
}
