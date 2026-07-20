import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { searchRuns } from '../api.js'
import { AppShell } from '../components/AppShell.jsx'
import { RunCard } from '../components/RunCard.jsx'

export function Search () {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [runs, setRuns] = useState([])
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  async function submit (event) {
    event.preventDefault()
    const text = query.trim()
    if (!text) return
    setParams({ q: text })
    setError('')
    setSearched(true)
    try { setRuns(await searchRuns(text).then(data => data.runs)) } catch (cause) { setError(cause.message) }
  }

  return (
    <AppShell eyebrow='Archive' title='Search'>
      <form onSubmit={submit} className='flex max-w-2xl gap-2'><input value={query} onChange={event => setQuery(event.target.value)} placeholder='Task, decision, or blocker' className='min-w-0 flex-1 rounded border border-olive-300 bg-white px-3 py-2 text-sm text-olive-950 outline-none ring-olive-300 placeholder:text-olive-500 focus:ring-2' /><button className='rounded bg-olive-800 px-4 text-sm font-semibold text-olive-50 hover:bg-olive-900'>Search</button></form>
      {error && <p className='mt-4 text-xs text-rose-700'>{error}</p>}
      {searched && <section className='mt-5'><p className='mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-olive-600'>{runs.length} matching runs</p><div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>{runs.map(run => <RunCard key={run.id} run={run} />)}</div>{!runs.length && <p className='border border-dashed border-olive-300 p-5 text-xs text-olive-600'>No matching work found.</p>}</section>}
    </AppShell>
  )
}
