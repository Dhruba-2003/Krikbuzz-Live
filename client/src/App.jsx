import { useEffect, useState } from 'react'
import { Navbar } from './components/layout/Navbar'
import { Account } from './components/auth/Account'

export default function App() {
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
      if (response.ok) setUser((await response.json()).user)
      else if (response.status === 401) sessionStorage.removeItem('token')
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
    <>
      <Navbar user={user} signIn={() => setMode('login')} signOut={signOut} />
      <main>
        <section>
          <small>{user ? 'Your account' : 'Krikbuzz Live'}</small>
          <h1>{user ? 'Welcome, ' + user.name : 'Your cricket community.'}</h1>
          {user ? <p>{user.email} ? {user.role}</p> : <>
            <p>Join fellow cricket fans with a free account.</p>
            <button className="primary" onClick={() => setMode('signup')}>Create account</button>
          </>}
        </section>
      </main>
      {mode && <Account signup={mode === 'signup'} close={() => setMode(null)} save={save} />}
    </>
  )
}
