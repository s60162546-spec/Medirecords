import { useState } from 'react'
import { supabase } from './supabaseClient'

function Scanner() {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [records, setRecords] = useState(null)
  const [patientId, setPatientId] = useState(null)

  async function handleScan(e) {
    e.preventDefault()
    setStatus('Checking code...')
    setRecords(null)

    const { data: tokenData, error: tokenError } = await supabase
      .from('access_tokens')
      .select('*')
      .eq('id', code.trim())
      .single()

    if (tokenError || !tokenData) {
      setStatus('Invalid code. Please check and try again.')
      return
    }

    if (tokenData.used) {
      setStatus('This code has already been used.')
      return
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      setStatus('This code has expired.')
      return
    }

    const { data: recordsData, error: recordsError } = await supabase
      .from('records')
      .select('*')
      .eq('user_id', tokenData.patient_id)
      .order('record_date', { ascending: false })

    if (recordsError) {
      setStatus('Error loading records: ' + recordsError.message)
      return
    }

    await supabase
      .from('access_tokens')
      .update({ used: true })
      .eq('id', tokenData.id)

    setRecords(recordsData)
    setPatientId(tokenData.patient_id)
    setStatus('')
    setCode('')
  }

  return (
    <div className="card">
      <div className="card-title">Scan patient access code</div>
      <p className="page-subheading" style={{ marginBottom: 16 }}>
        Enter the code shown on the patient's screen. Each code works once.
      </p>

      <form onSubmit={handleScan} className="record-form">
        <input
          type="text"
          placeholder="Paste or type access code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
        <button type="submit">Unlock records</button>
      </form>

      {status && <p className="status-msg error">{status}</p>}

      {records && (
        <div style={{ marginTop: 24 }}>
          <h2 className="records-heading">Patient history</h2>
          <p className="records-count">
            {records.length === 0
              ? 'No records found'
              : `${records.length} record${records.length > 1 ? 's' : ''}`}
          </p>
          <div className="timeline">
            {records.map((r) => (
              <div className="record-card" key={r.id}>
                <div className="record-card-top">
                  <strong>{r.patient_name}</strong>
                  {r.record_date && (
                    <span className="record-card-date">{r.record_date}</span>
                  )}
                </div>
                <div className="record-card-meta">
                  {r.doctor_name && <span>Dr. {r.doctor_name}</span>}
                  {r.hospital && <span> · {r.hospital}</span>}
                </div>
                {r.note && <p className="record-card-note">{r.note}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Scanner