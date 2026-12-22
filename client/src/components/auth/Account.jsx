import { useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
export function Account({ close, save, signup }) {
  const [create, toggle] = useState(signup),
    [error, err] = useState(''),
    [busy, set] = useState(false)
  async function submit(e) {
    e.preventDefault()
    set(true)
    try {
      const r = await fetch('/api/auth/' + (create ? 'signup' : 'login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      })
      if (r.status === 429) return err('Too many attempts. Try again in a minute.')
      const result = await r.json()
      if (!r.ok) return err(result.error)
      save(result)
      close()
    } catch {
      err('Connection failed. Try again.')
    } finally {
      set(false)
    }
  }
  return (
    <dialog aria-label={create ? "Create account" : "Sign in"}
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      onCancel={close}
    >
      <form onSubmit={submit}>
        <h2>
          {create ? 'Create account' : 'Sign in'}
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </h2>
        {create && (
          <label>
            Name
            <input required name="name" maxLength="50" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength="8"
            maxLength="128"
            placeholder="At least 8 characters"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          {create ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
        </button>
        <button
          type="button"
          onClick={() => {
            toggle(!create)
            err('')
          }}
        >
          {create ? 'Already registered? Sign in' : 'New here? Create account'}
        </button>
      </form>
    </dialog>
  )
}
