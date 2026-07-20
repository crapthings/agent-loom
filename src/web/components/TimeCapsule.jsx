import { autoUpdate, flip, offset, shift, useDismiss, useFloating, useInteractions } from '@floating-ui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getOverview } from '../api.js'
import { useAppStore } from '../store.js'

function hourLabel (hour) {
  return ((hour + 24) % 24).toString().padStart(2, '0')
}

function slotLabel (slot) {
  return `${hourLabel(Math.floor(slot / 6))}:${(slot % 6 * 10).toString().padStart(2, '0')}`
}

function eventSlot (event) {
  const time = new Date(event.occurred_at)
  return time.getHours() * 6 + Math.floor(time.getMinutes() / 10)
}

export function TimeCapsule () {
  const selectedDay = useAppStore(state => state.selectedDay)
  const overview = useAppStore(state => state.overview)
  const overviewDay = useAppStore(state => state.overviewDay)
  const setOverview = useAppStore(state => state.setOverview)
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [expanded, setExpanded] = useState(false)
  const [focusHour, setFocusHour] = useState(new Date().getHours())
  const [openSlot, setOpenSlot] = useState(null)
  const buttonRefs = useRef(new Map())
  const activeSlot = location.pathname.startsWith('/days/') ? Number(params.get('slot')) : null
  const { refs, floatingStyles, context } = useFloating({
    open: openSlot !== null,
    onOpenChange: open => { if (!open) setOpenSlot(null) },
    whileElementsMounted: autoUpdate,
    placement: 'top',
    middleware: [offset(12), flip({ padding: 12 }), shift({ padding: 12 })]
  })
  const dismiss = useDismiss(context)
  const { getFloatingProps } = useInteractions([dismiss])

  useEffect(() => {
    if (overviewDay === selectedDay) return
    getOverview(selectedDay).then(data => setOverview(selectedDay, data)).catch(() => {})
  }, [overviewDay, selectedDay, setOverview])

  useEffect(() => {
    if (openSlot !== null) refs.setReference(buttonRefs.current.get(openSlot) || null)
  }, [openSlot, refs])

  const slots = useMemo(() => {
    const counts = new Map()
    for (const event of overview?.timeline || []) {
      const slot = eventSlot(event)
      counts.set(slot, (counts.get(slot) || 0) + 1)
    }
    return Array.from({ length: 144 }, (_, slot) => ({ slot, count: counts.get(slot) || 0 }))
  }, [overview])
  const hourly = useMemo(() => Array.from({ length: 24 }, (_, hour) => ({ hour, count: slots.slice(hour * 6, hour * 6 + 6).reduce((total, slot) => total + slot.count, 0) })), [slots])
  const visibleSlots = slots.slice(focusHour * 6, focusHour * 6 + 12)
  const selectedEvents = useMemo(() => overview?.timeline.filter(event => eventSlot(event) === openSlot).slice(0, 4) || [], [overview, openSlot])
  const maxHourCount = Math.max(1, ...hourly.map(item => item.count))
  const maxSlotCount = Math.max(1, ...visibleSlots.map(item => item.count))

  function focus (hour) {
    setFocusHour(hour)
    setExpanded(true)
  }

  function selectSlot (slot) {
    setOpenSlot(null)
    navigate(`/days/${selectedDay}?slot=${slot}`)
  }

  return (
    <div className='pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 md:px-6'>
      <section className={`pointer-events-auto mx-auto max-w-6xl overflow-hidden rounded-t-xl border border-b-0 border-olive-300 bg-olive-50/95 shadow-[0_-10px_32px_rgba(60,70,35,0.14)] backdrop-blur transition-[height] duration-200 ${expanded ? 'h-[48vh] min-h-80' : 'h-[76px]'}`}>
        <div className='flex h-9 items-center border-b border-olive-200 px-3'><button onClick={() => setExpanded(value => !value)} className='flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-olive-700 hover:text-olive-950'><span className='text-olive-500'>{expanded ? '⌄' : '⌃'}</span>Trace</button><span className='ml-2 font-mono text-[10px] text-olive-500'>{selectedDay}</span>{expanded && <div className='ml-auto flex items-center gap-2'><button onClick={() => setFocusHour(hour => Math.max(0, hour - 1))} disabled={focusHour === 0} className='rounded px-2 py-1 text-xs text-olive-700 hover:bg-olive-100 disabled:opacity-30'>←</button><span className='font-mono text-[10px] text-olive-800'>{hourLabel(focusHour)}:00–{hourLabel(focusHour + 1)}:59</span><button onClick={() => setFocusHour(hour => Math.min(22, hour + 1))} disabled={focusHour === 22} className='rounded px-2 py-1 text-xs text-olive-700 hover:bg-olive-100 disabled:opacity-30'>→</button></div>}</div>
        {!expanded && <div className='grid h-[37px] grid-cols-12 gap-px px-2 py-1 sm:grid-cols-24'>{hourly.map(item => <button key={item.hour} onClick={() => focus(item.hour)} className='group flex min-w-0 flex-col justify-end rounded-sm px-px outline-none ring-olive-400 focus:ring-2' aria-label={`${hourLabel(item.hour)}:00, ${item.count} events`}><span className='w-full rounded-sm bg-olive-600/80 group-hover:bg-olive-800' style={{ height: `${item.count ? Math.max(3, item.count / maxHourCount * 18) : 2}px`, opacity: item.count ? 1 : 0.14 }} /><span className='hidden text-center font-mono text-[8px] text-olive-500 sm:block'>{hourLabel(item.hour)}</span></button>)}</div>}
        {expanded && (
          <div className='grid h-[calc(100%-36px)] grid-cols-12 divide-x divide-olive-200'>
            {visibleSlots.map(item => {
              const active = activeSlot === item.slot
              const open = openSlot === item.slot
              return <button key={item.slot} ref={element => { if (element) buttonRefs.current.set(item.slot, element) }} onClick={() => setOpenSlot(open ? null : item.slot)} className={`group relative min-w-0 border-t border-olive-200 outline-none ring-olive-400 focus:z-10 focus:ring-2 ${active ? 'bg-olive-200' : 'hover:bg-olive-100'}`} aria-label={`${slotLabel(item.slot)}, ${item.count} events`}><span className='absolute inset-x-2 bottom-8 rounded-sm bg-olive-600 transition group-hover:bg-olive-800' style={{ height: `${item.count ? Math.max(4, item.count / maxSlotCount * 65) : 2}px`, opacity: item.count ? 0.9 : 0.13 }} /><span className='absolute inset-x-0 bottom-3 text-center font-mono text-[9px] text-olive-600'>{slotLabel(item.slot).slice(3)}</span></button>
            })}
          </div>
        )}
      </section>
      {openSlot !== null && <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className='pointer-events-auto z-50 w-[min(320px,calc(100vw-24px))] rounded-lg border border-olive-300 bg-white p-3 shadow-xl'><div className='flex items-center justify-between border-b border-olive-200 pb-2'><p className='font-mono text-[11px] font-semibold text-olive-900'>{slotLabel(openSlot)}–{slotLabel(openSlot + 1)}</p><span className='font-mono text-[10px] text-olive-600'>{selectedEvents.length} events</span></div><div className='divide-y divide-olive-100'>{selectedEvents.length ? selectedEvents.map(event => <Link key={event.id} to={`/runs/${encodeURIComponent(event.run_id)}`} onClick={() => setOpenSlot(null)} className='block py-2 hover:text-olive-700'><p className='font-mono text-[9px] text-olive-500'>{event.type}</p><p className='mt-0.5 truncate text-xs text-olive-900'>{event.title}</p></Link>) : <p className='py-4 text-center text-xs text-olive-600'>No events reported.</p>}</div><button onClick={() => selectSlot(openSlot)} className='mt-2 w-full rounded bg-olive-800 px-3 py-2 text-xs font-medium text-olive-50 hover:bg-olive-900'>Open interval</button></div>}
    </div>
  )
}
