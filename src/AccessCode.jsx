import { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from './supabaseClient'

function AccessCode({ session }) {
  const [token, setToken] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [status, setStatus] = useState('')

  async function generateCode() {
    setStatus('Generating...')

    const { data, error } = await supabase
      .from('access_tokens')
      .insert({ patient_id: session.user.id })
      .select()
      .single()

    if (error) {
      setStatus('Error: ' + error.message)
      return
    }

    setToken(data)
    setStatus('')
  }

  useEffect(() => {
    if (!token) return

    const interval = setInterval(() => {
      const expiresAt = new Date(token.expires_at).getTime()
      const now = new Date().getTime()
      const diff = Math.max(0, Math.floor((expiresAt - now) / 1000))
      setSecondsLeft(diff)

      if (diff <= 0) {
        clearInterval(interval)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [token])

  const isExpired = token && secondsLeft <= 0

  return (
    <div className="card">
      <div className="card-title">Share with a doctor</div>
      <p className="page-subheading" style={{ marginBottom: 16 }}>
        Generate a one-time code. Valid for 5 minutes, and can only be scanned once.
      </p>

      {!token && (
        <button className="generate-btn" onClick={generateCode}>
          Generate access code
        </button>
      )}

      {token && !isExpired && (
        <div className="qr-wrapper">
          <QRCodeSVG value={token.id} size={200} fgColor="#0a1f1a" />
          <div className="raw-code">{token.id}</div>
          <div className="qr-timer">
            Expires in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </div>
          <button className="link-btn" onClick={() => setToken(null)}>
            Cancel and hide code
          </button>
        </div>
      )}

      {isExpired && (
        <div>
          <p className="status-msg error">This code has expired.</p>
          <button className="generate-btn" onClick={generateCode}>
            Generate a new code
          </button>
        </div>
      )}

      {status && <p className="status-msg">{status}</p>}
    </div>
  )
}

export default AccessCode