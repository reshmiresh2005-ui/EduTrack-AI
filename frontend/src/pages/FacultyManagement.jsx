
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function FacultyManagement() {
  const [faculty, setFaculty] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: ''
  })

  // Load faculty accounts
  const fetchFaculty = useCallback(async () => {
    try {
      setLoading(true)

      const response = await api.get('/auth/faculty')

      setFaculty(response.data.faculty || [])
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load faculty accounts.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFaculty()
  }, [fetchFaculty])

  // Handle form input
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Create faculty account
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    try {
      setSaving(true)

      const response = await api.post(
        '/auth/create-faculty',
        form
      )

      setMessage(response.data.message)

      setForm({
        full_name: '',
        email: '',
        password: ''
      })

      await fetchFaculty()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to create faculty account.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container">

      <h1>Faculty Management</h1>

      <p>Create and manage faculty accounts.</p>

      {/* Create Faculty Form */}
      <div className="card">

        <h2>Create Faculty Account</h2>

        {message && (
          <p style={{ color: 'green' }}>{message}</p>
        )}

        {error && (
          <p style={{ color: 'red' }}>{error}</p>
        )}

        <form onSubmit={handleSubmit}>

          <div style={{ marginBottom: '15px' }}>
            <label>Full Name</label>

            <input
              type="text"
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Enter faculty name"
              required
              minLength={2}
              maxLength={100}
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '8px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Email Address</label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter faculty email"
              required
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '8px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Password</label>

            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Create faculty password"
              required
              minLength={8}
              maxLength={72}
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '8px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '12px 22px',
              background: '#3949db',
              color: 'white',
              border: 'none',
              borderRadius: '7px',
              cursor: 'pointer'
            }}
          >
            {saving ? 'Creating...' : 'Create Faculty Account'}
          </button>

        </form>

      </div>

      {/* Faculty List */}
      <div className="card" style={{ marginTop: '25px' }}>

        <h2>Registered Faculty Members</h2>

        {loading ? (
          <p>Loading faculty accounts...</p>
        ) : faculty.length === 0 ? (
          <p>No faculty accounts found.</p>
        ) : (

          <div style={{ overflowX: 'auto' }}>

            <table style={{
              width: '100%',
              borderCollapse: 'collapse'
            }}>

              <thead>
                <tr>
                  <th style={{ padding: '12px', textAlign: 'left' }}>User ID</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Full Name</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Email</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Role</th>
                </tr>
              </thead>

              <tbody>
                {faculty.map((member) => (
                  <tr key={member.user_id}>
                    <td style={{ padding: '12px' }}>
                      {member.user_id}
                    </td>

                    <td style={{ padding: '12px' }}>
                      {member.full_name}
                    </td>

                    <td style={{ padding: '12px' }}>
                      {member.email}
                    </td>

                    <td style={{ padding: '12px' }}>
                      {member.role}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </div>

    </div>
  )
}

export default FacultyManagement
