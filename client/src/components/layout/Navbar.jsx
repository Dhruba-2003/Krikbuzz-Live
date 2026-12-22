import { UserRound } from 'lucide-react'

export function Navbar({ user, signIn, signOut }) {
  return (
    <header>
      <nav>
        <div className="brand"><img src="/mark.svg" alt="" />Krikbuzz <em>Live</em></div>
        <button onClick={user ? signOut : signIn}>
          <UserRound size={17} /> {user ? 'Sign out' : 'Sign in'}
        </button>
      </nav>
    </header>
  )
}
