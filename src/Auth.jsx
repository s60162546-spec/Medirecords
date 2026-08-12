import { useState } from 'react'
import { supabase } from './supabaseClient'

function Auth() {
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('patient')
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password })

      if (error) {
        setMessage('Error: ' + error.message)
        return
      }

      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: data.user.id,
          role: role,
          full_name: fullName,
        })

        if (profileError) {
          setMessage('Account created, but profile setup failed: ' + profileError.message)
          return
        }
      }

      setMessage('Check your email to confirm your account before logging in.')
    } else if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setMessage('Error: ' + error.message)
      }
    } else if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/reset-password',
      })

      if (error) {
        setMessage('Error: ' + error.message)
      } else {
        setMessage('Check your email for a password reset link.')
      }
    }
  }

  return (
    <div className="auth-box">
      <h2>
        {mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Log in'}
      </h2>
      <form onSubmit={handleSubmit} className="record-form">
        {mode === 'signup' && (
          <>
            <div>
              <label className="field-label">Full name</label>
              <input
                type="text"
                placeholder="Your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">I am a</label>
              <div className="role-toggle">
                <button
                  type="button"
                  className={role === 'patient' ? 'role-btn active' : 'role-btn'}
                  onClick={() => setRole('patient')}
                >
                  Patient
                </button>
                <button
                  type="button"
                  className={role === 'doctor' ? 'role-btn active' : 'role-btn'}
                  onClick={() => setRole('doctor')}
                >
                  Doctor
                </button>
              </div>
            </div>
          </>
        )}

        <div>
          <label className="field-label">Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {mode !== 'forgot' && (
          <div>
            <label className="field-label">Password</label>
            <input
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
        )}

        <button type="submit">
          {mode === 'signup' ? 'Sign up' : mode === 'forgot' ? 'Send reset link' : 'Log in'}
        </button>
      </form>

      {message && <p className="status-msg">{message}</p>}

      {mode === 'login' && (
        <>
          <button className="link-btn" onClick={() => setMode('forgot')}>
            Forgot password?
          </button>
          <button className="link-btn" onClick={() => setMode('signup')}>
            Don't have an account? Sign up
          </button>
        </>
      )}

      {mode === 'signup' && (
        <button className="link-btn" onClick={() => setMode('login')}>
          Already have an account? Log in
        </button>
      )}

      {mode === 'forgot' && (
        <button className="link-btn" onClick={() => setMode('login')}>
          Back to log in
        </button>
      )}
    </div>
  )
}

export default Auth