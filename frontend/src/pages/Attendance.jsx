
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Attendance() {
  const [records, setRecords] = useState([])
  const [students, setStudents] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    student_id: '',
    subject_id: '',
    attendance_date: new Date().toLocaleDateString('en-CA'),
    session_no: 1,
    status: 'Present'
  }

  const [form, setForm] = useState(emptyForm)

  // Load attendance, students and subjects
  const fetchData = useCallback(async () => {
    setLoading(true)

    try {
      const [
        attendanceResponse,
        studentResponse,
        subjectResponse
      ] = await Promise.all([
        api.get('/attendance/'),
        api.get('/students/'),
        api.get('/subjects/')
      ])

      setRecords(attendanceResponse.data.attendance || [])
      setStudents(studentResponse.data.students || [])
      setSubjects(subjectResponse.data.subjects || [])
      setError('')

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load attendance, students or subjects.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData()
  }, [fetchData])

  // Handle form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Save or update attendance
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    if (!form.student_id || !form.subject_id) {
      setError('Please select a student and subject.')
      return
    }

    if (!form.attendance_date) {
      setError('Please select an attendance date.')
      return
    }

    if (
      !Number.isInteger(Number(form.session_no)) ||
      Number(form.session_no) < 1
    ) {
      setError('Session number must be at least 1.')
      return
    }

    const attendanceData = {
      student_id: Number(form.student_id),
      subject_id: Number(form.subject_id),
      attendance_date: form.attendance_date,
      session_no: Number(form.session_no),
      status: form.status
    }

    try {
      if (editingId) {
        await api.put(`/attendance/${editingId}`, {
          attendance_date: attendanceData.attendance_date,
          session_no: attendanceData.session_no,
          status: attendanceData.status
        })

        setMessage('Attendance updated successfully!')

      } else {
        await api.post('/attendance/', attendanceData)

        setMessage('Attendance recorded successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to save attendance.'
      )
    }
  }

  // Edit attendance
  const handleEdit = (record) => {
    setEditingId(record.attendance_id)

    setForm({
      student_id: String(record.student_id),
      subject_id: String(record.subject_id),
      attendance_date: String(record.attendance_date).slice(0, 10),
      session_no: record.session_no,
      status: record.status
    })

    setMessage('')
    setError('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Delete attendance
  const handleDelete = async (id) => {
    if (!window.confirm(
      'Are you sure you want to delete this attendance record?'
    )) {
      return
    }

    setMessage('')
    setError('')

    try {
      await api.delete(`/attendance/${id}`)

      setMessage('Attendance deleted successfully!')

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete attendance.'
      )
    }
  }

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
    setError('')
  }

  // Get student name
  const getStudentName = (id) => {
    const student = students.find(
      s => Number(s.student_id) === Number(id)
    )

    return student
      ? `${student.full_name} (${student.register_number})`
      : `Student ${id}`
  }

  // Get subject name
  const getSubjectName = (id) => {
    const subject = subjects.find(
      s => Number(s.subject_id) === Number(id)
    )

    return subject
      ? subject.subject_name
      : `Subject ${id}`
  }

  return (
    <div className="panel">

      <h1>Attendance Management</h1>

      <p>Record and manage student attendance</p>

      {/* Attendance Form */}
      <div className="student-form">

        <h2>
          {editingId
            ? 'Update Attendance'
            : 'Mark Student Attendance'}
        </h2>

        <form onSubmit={handleSubmit}>

          <div className="form-grid">

            {/* Select Student */}
            <select
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              required
              disabled={Boolean(editingId)}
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

            {/* Select Subject */}
            <select
              name="subject_id"
              value={form.subject_id}
              onChange={handleChange}
              required
              disabled={Boolean(editingId)}
            >
              <option value="">Select Subject</option>

              {subjects.map(subject => (
                <option
                  key={subject.subject_id}
                  value={subject.subject_id}
                >
                  {subject.subject_name} ({subject.subject_code})
                </option>
              ))}
            </select>

            {/* Attendance Date */}
            <input
              type="date"
              name="attendance_date"
              value={form.attendance_date}
              onChange={handleChange}
              required
            />

            {/* Session Number */}
            <input
              type="number"
              name="session_no"
              min="1"
              step="1"
              placeholder="Session Number"
              value={form.session_no}
              onChange={handleChange}
              required
            />

            {/* Attendance Status */}
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              required
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
            </select>

          </div>

          <button type="submit">
            {editingId
              ? 'Update Attendance'
              : 'Save Attendance'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
            >
              Cancel
            </button>
          )}

        </form>

      </div>

      {/* Messages */}
      {message && (
        <p className="success-message">{message}</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* Attendance Records */}
      <h2>Attendance Records ({records.length})</h2>

      {loading ? (
        <p>Loading attendance...</p>
      ) : (

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Session</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {records.map(record => (

                <tr key={record.attendance_id}>

                  <td>{record.attendance_id}</td>

                  <td>
                    {getStudentName(record.student_id)}
                  </td>

                  <td>
                    {getSubjectName(record.subject_id)}
                  </td>

                  <td>
                    {String(record.attendance_date).slice(0, 10)}
                  </td>

                  <td>{record.session_no}</td>

                  <td>{record.status}</td>

                  <td>

                    <button
                      type="button"
                      onClick={() => handleEdit(record)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(record.attendance_id)
                      }
                    >
                      Delete
                    </button>

                  </td>

                </tr>

              ))}

              {records.length === 0 && (
                <tr>
                  <td colSpan="7">
                    No attendance records found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      )}

    </div>
  )
}

export default Attendance
