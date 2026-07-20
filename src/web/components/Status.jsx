const colors = {
  running: 'bg-sky-100 text-sky-800',
  waiting: 'bg-amber-100 text-amber-800',
  blocked: 'bg-orange-100 text-orange-800',
  completed: 'bg-olive-200 text-olive-800',
  failed: 'bg-rose-100 text-rose-800'
}

export function Status ({ value }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${colors[value] || 'bg-olive-100 text-olive-700'}`}><i className='size-1.5 rounded-full bg-current' />{value}</span>
}

export function EventIcon ({ type }) {
  const symbols = { started: '→', checkpoint: '·', decision: '◇', obstacle: '!', artifact: '↗', completed: '✓', failed: '×' }
  return <span className='grid size-7 shrink-0 place-items-center rounded-full border border-olive-200 bg-olive-100 font-mono text-sm text-olive-700'>{symbols[type] || '·'}</span>
}
