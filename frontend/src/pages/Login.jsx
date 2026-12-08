
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

function Login() {
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')
  const [studentId, setStudentId] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.')
          return
        }

        await api.post('/auth/register', {
          student_id: Number(studentId),
          full_name: fullName,
          email,
          password
        })

        setSuccess('Account created successfully! Please log in.')
        setMode('login')
        setPassword('')
        setConfirmPassword('')
        setStudentId('')
        setFullName('')
      } else {
        const response = await api.post('/auth/login', {
          email,
          password
        })

        localStorage.setItem(
          'access_token',
          response.data.access_token
        )

        localStorage.setItem(
          'user',
          JSON.stringify(response.data.user)
        )

        navigate('/')
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '12px',
    margin: '8px 0 18px',
    border: '1px solid #d1d5db',
    borderRadius: '7px'
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: '#f4f6fb',
      padding: '20px'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '420px',
          background: 'white',
          padding: '35px',
          borderRadius: '14px',
          boxShadow: '0 5px 25px rgba(0,0,0,0.08)'
        }}
      >
        <h1 style={{
          textAlign: 'center',
          color: '#26345c'
        }}>
          EduTrack AI
        </h1>

        <p style={{
          textAlign: 'center',
          color: '#64748b',
          margin: '12px 0 25px'
        }}>
          {mode === 'login'
            ? 'Student Login'
            : 'Create Student Account'}
        </p>

        {mode === 'register' && (
          <>
            <label>Student ID</label>
            <input
              type="number"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter your Student ID"
              required
              style={inputStyle}
            />

            <label>Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
              style={inputStyle}
            />
          </>
        )}

        <label>Email Address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your registered email"
          required
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          minLength={8}
          required
          style={inputStyle}
        />

        {mode === 'register' && (
          <>
            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              minLength={8}
              required
              style={inputStyle}
            />
          </>
        )}

        {error && (
          <p style={{ color: 'red', marginBottom: '15px' }}>
            {error}
          </p>
        )}

        {success && (
          <p style={{ color: 'green', marginBottom: '15px' }}>
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '13px',
            background: '#344bdb',
            color: 'white',
            border: 'none',
            borderRadius: '7px',
            cursor: 'pointer'
          }}
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Login'
              : 'Create Account'}
        </button>

        <p style={{
          textAlign: 'center',
          marginTop: '22px',
          color: '#64748b'
        }}>
          {mode === 'login'
            ? "Don't have an account? "
            : 'Already have an account? '}

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
              setSuccess('')
            }}
            style={{
              border: 'none',
              background: 'none',
              color: '#344bdb',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            {mode === 'login' ? 'Register' : 'Login'}
          </button>
        </p>
      </form>
    </div>
  )
}

export default Login
