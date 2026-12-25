import { Moon, Sun, UserRound } from 'lucide-react'

export function Navbar({ user, signIn, signOut, tab, go, dark, theme }) {
  return (
    <header>
        <div className="wrap">
          <button className="brand" onClick={() => go(0)}>
            <svg width="34" height="34" viewBox="0 0 36 36">
              <path fill="#55eabb" d="M8 3H17L14 16 26 3H36L21 19 30 33H19L13 22 10 33H1Z" />
            </svg>
            Krikbuzz <em>Live</em>
          </button>
          <nav>
            {['Match centre', 'Scorecard', 'Overs', 'Predict', 'Chat', 'Ask'].map((t, k) => (
              <button
                key={t}
                aria-pressed={tab === k}
                className={tab === k ? 'active' : ''}
                onClick={() => go(k)}
              >
                {k === 0 ? <><span className="wide-name">Match centre</span><span className="short-name">Live</span></> : t}
              </button>
            ))}
          </nav>
          <button className="theme" aria-label="Change theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="login" title={user?.name} onClick={() => (user ? signOut() : signIn())}>
            <UserRound size={17} />
            {user ? 'Sign out' : 'Sign in'}
          </button>
        </div>
      </header>
        )
}
