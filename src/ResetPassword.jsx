import { useState } from 'react'
import { supabase } from './supabaseClient'

function ResetPassword() {
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  async function handleReset(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setMessage('Error: ' + error.message)
    } else {
      setMessage('Password updated. You can now log in.')
    }
  }

  return (
    <div className="auth-box">
      <h2>Set a new password</h2>
      <form onSubmit={handleReset} className="record-form">
        <div>
          <label className="field-label">New password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <button type="submit">Update password</button>
      </form>
      {message && <p className="status-msg">{message}</p>}
    </div>
  )
}

export default ResetPassword