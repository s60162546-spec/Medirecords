import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import AccessCode from './AccessCode'
import Scanner from './Scanner'
import ResetPassword from './ResetPassword'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [role, setRole] = useState(null)
  const [patientName, setPatientName] = useState('')
  const [doctorName, setDoctorName] = useState('')
  const [hospital, setHospital] = useState('')
  const [note, setNote] = useState('')
  const [recordDate, setRecordDate] = useState('')
  const [status, setStatus] = useState('')
  const [isError, setIsError] = useState(false)
  const [records, setRecords] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (_event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      }
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function fetchRole() {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!error && data) {
      setRole(data.role)
    }
  }

  useEffect(() => {
    if (session) {
      fetchRole()
    }
  }, [session])

  async function fetchRecords() {
    const { data, error } = await supabase
      .from('records')
      .select('*')
      .order('record_date', { ascending: false })

    if (!error) {
      setRecords(data)
    }
  }

  useEffect(() => {
    if (session && role === 'patient') {
      fetchRecords()
    }
  }, [session, role])

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('Saving...')
    setIsError(false)

    const { error } = await supabase.from('records').insert({
      patient_name: patientName,
      doctor_name: doctorName,
      hospital: hospital,
      note: note,
      record_date: recordDate || null,
      user_id: session.user.id,
    })

    if (error) {
      setStatus('Error: ' + error.message)
      setIsError(true)
    } else {
      setStatus('Record saved.')
      setIsError(false)
      setPatientName('')
      setDoctorName('')
      setHospital('')
      setNote('')
      setRecordDate('')
      fetchRecords()
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setRole(null)
  }

  if (isPasswordRecovery) {
    return <ResetPassword />
  }

  if (!session) {
    return (
      <div>
        <header className="app-header">
          <div>
            <div className="app-logo">Medi<span>Record</span></div>
            <div className="app-tagline">Your health history, always with you</div>
          </div>
        </header>
        <div className="auth-wrapper">
          <Auth />
        </div>
      </div>
    )
  }

  if (session && role === null) {
    return (
      <div>
        <header className="app-header">
          <div>
            <div className="app-logo">Medi<span>Record</span></div>
            <div className="app-tagline">Your health history, always with you</div>
          </div>
        </header>
        <main className="app-content">
          <p>Loading your account...</p>
        </main>
      </div>
    )
  }

  return (
    <div>
      <header className="app-header">
        <div>
          <div className="app-logo">Medi<span>Record</span></div>
          <div className="app-tagline">Your health history, always with you</div>
        </div>
        <div className="app-header-right">
          <span className="app-header-email">
            {session.user.email} · {role === 'doctor' ? 'Doctor' : 'Patient'}
          </span>
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="app-content">
        {role === 'doctor' ? (
          <>
            <h1 className="page-heading">Doctor dashboard</h1>
            <p className="page-subheading">Scan or enter a patient's access code to view their records.</p>
            <Scanner />
          </>
        ) : (
          <>
            <h1 className="page-heading">Your records</h1>
            <p className="page-subheading">Add a new entry or browse your history below.</p>

            <AccessCode session={session} />

            <div className="card">
              <div className="card-title">Add a medical record</div>
              <form onSubmit={handleSubmit} className="record-form">
                <div>
                  <label className="field-label">Patient name</label>
                  <input
                    type="text"
                    placeholder="e.g. Satyam Singh"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Doctor's name</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Sharma"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Hospital / clinic</label>
                  <input
                    type="text"
                    placeholder="e.g. Bhati Clinic"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Date</label>
                  <input
                    type="date"
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                  />
                </div>
                <div className="full-width">
                  <label className="field-label">Note</label>
                  <textarea
                    placeholder="Diagnosis, prescription, or anything worth remembering..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                  />
                </div>
                <button type="submit">Save record</button>
              </form>
              {status && (
                <p className={isError ? 'status-msg error' : 'status-msg'}>{status}</p>
              )}
            </div>

            <h2 className="records-heading">History</h2>
            <p className="records-count">
              {records.length === 0
                ? 'No records yet'
                : `${records.length} record${records.length > 1 ? 's' : ''}`}
            </p>

            {records.length === 0 ? (
              <div className="empty-state">
                Nothing here yet. Add your first record above to start building your health timeline.
              </div>
            ) : (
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
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default App