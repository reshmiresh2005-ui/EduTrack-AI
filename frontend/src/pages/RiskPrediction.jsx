
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function RiskPrediction() {
  const [predictions, setPredictions] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [autoLoading, setAutoLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)

  const [form, setForm] = useState({
    student_id: '',
    attendance_percentage: '',
    average_marks: ''
  })

  const fetchData = useCallback(async () => {
    try {
      const [predictionResponse, studentResponse] = await Promise.all([
        api.get('/predictions/'),
        api.get('/students/')
      ])

      setPredictions(predictionResponse.data.predictions || [])
      setStudents(studentResponse.data.students || [])
      setError('')
    } catch {
      setError('Unable to load predictions or students.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData()
  }, [fetchData])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })

    setError('')
    setMessage('')
    setResult(null)
  }

  // Manual prediction
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setResult(null)

    if (!form.student_id) {
      setError('Please select a student.')
      return
    }

    const attendance = Number(form.attendance_percentage)
    const marks = Number(form.average_marks)

    if (
      attendance < 0 || attendance > 100 ||
      marks < 0 || marks > 100
    ) {
      setError('Attendance and marks must be between 0 and 100.')
      return
    }

    try {
      const response = await api.post('/predictions/', {
        student_id: Number(form.student_id),
        attendance_percentage: attendance,
        average_marks: marks
      })

      setResult(response.data)
      setMessage('Manual AI prediction generated successfully!')

      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to generate prediction.'
      )
    }
  }

  // Automatic prediction using database records
  const handleAutomaticPrediction = async () => {
    setError('')
    setMessage('')
    setResult(null)

    if (!form.student_id) {
      setError('Please select a student first.')
      return
    }

    setAutoLoading(true)

    try {
      const response = await api.post(
        `/predictions/auto/${form.student_id}`
      )

      setResult(response.data)
      setMessage('Automatic AI prediction generated successfully!')

      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to generate automatic prediction.'
      )
    } finally {
      setAutoLoading(false)
    }
  }

  const getStudentName = (id) => {
    const student = students.find(
      s => s.student_id === Number(id)
    )

    return student
      ? `${student.full_name} (${student.register_number})`
      : `Student ${id}`
  }

  const getRiskColor = (level) => {
    if (level === 'High') return '#dc2626'
    if (level === 'Medium') return '#d97706'
    return '#16a34a'
  }

  return (
    <div className="panel">
      <h1>AI Risk Prediction</h1>

      <p>
        Predict student academic performance risk using Machine Learning.
      </p>

      <div className="student-form">
        <h2>Generate New Prediction</h2>

        <div className="form-grid">
          <select
            name="student_id"
            value={form.student_id}
            onChange={handleChange}
            required
          >
            <option value="">Select Student</option>

            {students.map(student => (
              <option
                key={student.student_id}
                value={student.student_id}
              >
                {student.full_name} ({student.register_number})
              </option>
            ))}
          </select>
        </div>

        <h3 style={{ marginTop: '20px' }}>
          Automatic Prediction
        </h3>

        <p style={{ marginBottom: '12px' }}>
          Automatically calculate attendance and marks from database records.
        </p>

        <button
          type="button"
          onClick={handleAutomaticPrediction}
          disabled={autoLoading}
        >
          {autoLoading
            ? 'Calculating and Predicting...'
            : 'Calculate from Records & Predict'}
        </button>

        <hr style={{ margin: '25px 0' }} />

        <h3>Manual Prediction</h3>

        <p style={{ marginBottom: '12px' }}>
          Or enter attendance and marks manually.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <input
              type="number"
              name="attendance_percentage"
              placeholder="Attendance Percentage"
              min="0"
              max="100"
              step="any"
              value={form.attendance_percentage}
              onChange={handleChange}
              required
            />

            <input
              type="number"
              name="average_marks"
              placeholder="Average Marks"
              min="0"
              max="100"
              step="any"
              value={form.average_marks}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit">
            Generate Manual Prediction
          </button>
        </form>
      </div>

      {message && (
        <p className="success-message">{message}</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {result && (
        <div className="student-form">
          <h2>AI Prediction Result</h2>

          <p>
            <strong>Student:</strong>{' '}
            {getStudentName(result.student_id)}
          </p>

          <p>
            <strong>Attendance:</strong>{' '}
            {result.attendance_percentage}%
          </p>

          <p>
            <strong>Average Marks:</strong>{' '}
            {result.average_marks}%
          </p>

          {result.total_sessions !== undefined && (
            <>
              <p>
                <strong>Total Sessions:</strong>{' '}
                {result.total_sessions}
              </p>

              <p>
                <strong>Attended Sessions:</strong>{' '}
                {result.attended_sessions}
              </p>
            </>
          )}

          <p>
            <strong>Risk Score:</strong>{' '}
            {result.risk_score}/100
          </p>

          <h2
            style={{
              color: getRiskColor(result.risk_level),
              marginTop: '15px'
            }}
          >
            {result.risk_level} Risk
          </h2>

          <p>
            <strong>Model:</strong>{' '}
            {result.model_version}
          </p>
        </div>
      )}

      <h2>Prediction History ({predictions.length})</h2>

      {loading ? (
        <p>Loading predictions...</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Prediction ID</th>
                <th>Student</th>
                <th>Attendance</th>
                <th>Average Marks</th>
                <th>Risk Score</th>
                <th>Risk Level</th>
                <th>Model Version</th>
              </tr>
            </thead>

            <tbody>
              {predictions.map(item => (
                <tr key={item.prediction_id}>
                  <td>{item.prediction_id}</td>
                  <td>{getStudentName(item.student_id)}</td>
                  <td>{item.attendance_percentage}%</td>
                  <td>{item.average_marks}%</td>
                  <td>{item.risk_score}</td>

                  <td
                    style={{
                      color: getRiskColor(item.risk_level),
                      fontWeight: 'bold'
                    }}
                  >
                    {item.risk_level}
                  </td>

                  <td>{item.model_version}</td>
                </tr>
              ))}

              {predictions.length === 0 && (
                <tr>
                  <td colSpan="7">
                    No predictions generated yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <p
        style={{
          marginTop: '20px',
          fontSize: '13px',
          color: '#777'
        }}
      >
        Note: This demonstration model is trained using synthetic data.
        Predictions should not be treated as confirmed academic outcomes.
      </p>
    </div>
  )
}

export default RiskPrediction
