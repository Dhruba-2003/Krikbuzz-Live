import { MatchCenter } from './pages/MatchCenter'
import { useEffect, useState } from 'react'
import { Navbar } from './components/layout/Navbar'
import { Account } from './components/auth/Account'

export default function App() {
  const [tab, go] = useState(0)
  const [dark, theme] = useState(false)
  const [mode, setMode] = useState(null)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const token = sessionStorage.getItem('token')
    if (!token) return
    const controller = new AbortController()
    fetch('/api/auth/me', {
      headers: { Authorization: 'Bearer ' + token },
      signal: controller.signal,
    }).then(async response => {
      if (sessionStorage.getItem('token') !== token) return
      if (response.ok) {
        const { user } = await response.json()
        if (sessionStorage.getItem('token') === token) setUser({ ...user, id: user.id ?? user._id })
      } else if (response.status === 401) sessionStorage.removeItem('token')
    }).catch(() => {})
    return () => controller.abort()
  }, [])

  function signOut() {
    sessionStorage.removeItem('token')
    setUser(null)
  }

  function save(account) {
    sessionStorage.setItem('token', account.token)
    setUser(account.user)
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <Navbar {...{ user, tab, go, dark, theme }} signIn={() => setMode('login')} signOut={signOut} />
      <MatchCenter {...{ user, tab, go }} show={() => setMode('login')} />
      {mode && <Account signup={mode === 'signup'} close={() => setMode(null)} save={save} />}
    </div>
  )
}
