import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { getSession } from './api.js'
import { useAppStore } from './store.js'
import { Dashboard } from './pages/Dashboard.jsx'
import { Login } from './pages/Login.jsx'
import { RunDetail } from './pages/RunDetail.jsx'
import { Search } from './pages/Search.jsx'

export function App () {
  const authenticated = useAppStore(state => state.authenticated)
  const setAuthenticated = useAppStore(state => state.setAuthenticated)

  useEffect(() => {
    getSession().then(() => setAuthenticated(true)).catch(() => setAuthenticated(false))
  }, [setAuthenticated])

  if (authenticated === null) return <main className='grid min-h-screen place-items-center bg-olive-50 text-olive-700'><p className='font-mono text-sm tracking-[0.2em]'>LOADING LOOMSCOPE</p></main>

  return (
    <Routes>
      <Route path='/login' element={authenticated ? <Navigate to='/' replace /> : <Login />} />
      <Route element={authenticated ? <Protected /> : <Navigate to='/login' replace />}>
        <Route path='/' element={<Dashboard />} />
        <Route path='/days/:day' element={<Dashboard />} />
        <Route path='/runs/:runId' element={<RunDetail />} />
        <Route path='/search' element={<Search />} />
      </Route>
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  )
}

function Protected () {
  return <Outlet />
}
