import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api.js'
import { useAppStore } from '../store.js'

export function Login () {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setAuthenticated = useAppStore(state => state.setAuthenticated)
  const navigate = useNavigate()

  async function submit (event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(password)
      setAuthenticated(true)
      navigate('/')
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className='grid min-h-screen place-items-center bg-olive-50 px-5 text-olive-950'>
      <form onSubmit={submit} className='w-full max-w-sm border border-olive-200 bg-white p-7 shadow-sm md:p-9'>
        <span className='grid size-9 place-items-center rounded bg-olive-800 text-lg text-olive-50'>⌁</span>
        <h1 className='mt-6 font-display text-3xl tracking-[-0.04em] text-olive-950'>Loomscope</h1>
        <label className='mt-6 block text-xs font-medium text-olive-700'>Access password<input autoFocus type='password' value={password} onChange={event => setPassword(event.target.value)} className='mt-2 w-full rounded border border-olive-300 bg-olive-50 px-3 py-3 text-sm text-olive-950 outline-none ring-olive-300 placeholder:text-olive-500 focus:ring-2' placeholder='Enter password' /></label>
        {error && <p className='mt-3 text-xs text-rose-700'>{error}</p>}
        <button disabled={busy} className='mt-5 w-full rounded bg-olive-800 px-4 py-3 text-sm font-semibold text-olive-50 transition hover:bg-olive-900 disabled:opacity-60'>{busy ? 'Signing in…' : 'Open workspace'}</button>
      </form>
    </main>
  )
}
