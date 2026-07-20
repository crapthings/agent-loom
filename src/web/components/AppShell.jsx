import { Link, useNavigate } from 'react-router-dom'
import { logout } from '../api.js'
import { useAppStore } from '../store.js'
import { TimeCapsule } from './TimeCapsule.jsx'

export function AppShell ({ children, eyebrow, title, actions }) {
  const navigate = useNavigate()
  const setAuthenticated = useAppStore(state => state.setAuthenticated)

  async function signOut () {
    await logout().catch(() => {})
    setAuthenticated(false)
    navigate('/login')
  }

  return (
    <div className='min-h-screen bg-olive-50 text-olive-950'>
      <div className='min-w-0'>
        <header className='flex h-14 items-center justify-between border-b border-olive-200 bg-olive-50/85 px-4 backdrop-blur md:px-6'>
          <Link to='/' className='flex items-center gap-3'><span className='grid size-7 place-items-center rounded bg-olive-800 text-olive-50'>⌁</span><span className='font-display text-sm text-olive-950'>Loomscope</span></Link>
          <button onClick={signOut} className='text-xs text-olive-600 hover:text-olive-950'>Sign out</button>
        </header>
        <main className='px-4 pb-24 pt-5 md:px-6 md:pb-24 md:pt-6'>
          <section className='mb-5 flex flex-col justify-between gap-4 border-b border-olive-200 pb-4 md:flex-row md:items-end'>
            <div><p className='mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-olive-600'>{eyebrow}</p><h1 className='font-display text-2xl tracking-[-0.03em] text-olive-950'>{title}</h1></div>
            {actions && <div className='flex items-center gap-2'>{actions}</div>}
          </section>
          {children}
        </main>
        <TimeCapsule />
      </div>
    </div>
  )
}
