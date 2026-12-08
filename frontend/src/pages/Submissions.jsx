
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Submissions() {
  const [submissions, setSubmissions] = useState([])
  const [students, setStudents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    assignment_id: '',
    student_id: '',
    submitted_at: '',
    status: 'Missing',
    marks_obtained: ''
  }

  const [form, setForm] = useState(emptyForm)

  // Load submissions, students and assignments
  const fetchData = useCallback(async () => {
    try {
      const [
        submissionResponse,
        studentResponse,
        assignmentResponse
      ] = await Promise.all([
        api.get('/submissions/'),
        api.get('/students/'),
        api.get('/assignments/')
      ])

      setSubmissions(
        submissionResponse.data.submissions || []
      )

      setStudents(
        studentResponse.data.students || []
      )

      setAssignments(
        assignmentResponse.data.assignments || []
      )

      setError('')

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load submissions, students or assignments.'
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

  // Convert selected date into a valid ISO date-time
  const convertDateToISO = (dateValue) => {
    if (!dateValue) {
      return null
    }

    const date = new Date(`${dateValue}T00:00:00`)

    if (Number.isNaN(date.getTime())) {
      throw new Error('Please select a valid submission date.')
    }

    return date.toISOString()
  }

  // Save or update submission
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    if (!form.student_id || !form.assignment_id) {
      setError('Please select a student and assignment.')
      return
    }

    try {
      const submissionData = {
        assignment_id: Number(form.assignment_id),
        student_id: Number(form.student_id),
        submitted_at: convertDateToISO(form.submitted_at),
        status: form.status,
        marks_obtained: form.marks_obtained === ''
          ? null
          : Number(form.marks_obtained)
      }

      if (
        submissionData.marks_obtained !== null &&
        submissionData.marks_obtained < 0
      ) {
        setError('Marks cannot be negative.')
        return
      }

      if (editingId) {
        await api.put(`/submissions/${editingId}`, {
          submitted_at: submissionData.submitted_at,
          status: submissionData.status,
          marks_obtained: submissionData.marks_obtained
        })

        setMessage('Submission updated successfully!')

      } else {
        await api.post('/submissions/', submissionData)

        setMessage('Submission recorded successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to save submission.'
      )
    }
  }

  // Edit submission
  const handleEdit = (submission) => {
    setEditingId(submission.submission_id)

    setForm({
      assignment_id: String(submission.assignment_id),
      student_id: String(submission.student_id),

      // Date-only value prevents incomplete time errors
      submitted_at: submission.submitted_at
        ? String(submission.submitted_at).slice(0, 10)
        : '',

      status: submission.status,
      marks_obtained: submission.marks_obtained ?? ''
    })

    setMessage('')
    setError('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Delete submission
  const handleDelete = async (id) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this submission?'
      )
    ) {
      return
    }

    setMessage('')
    setError('')

    try {
      await api.delete(`/submissions/${id}`)

      setMessage('Submission deleted successfully!')

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete submission.'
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

  // Find student name
  const getStudentName = (id) => {
    const student = students.find(
      s => Number(s.student_id) === Number(id)
    )

    return student
      ? `${student.full_name} (${student.register_number})`
      : `Student ${id}`
  }

  // Find assignment name
  const getAssignmentName = (id) => {
    const assignment = assignments.find(
      a => Number(a.assignment_id) === Number(id)
    )

    return assignment
      ? assignment.title
      : `Assignment ${id}`
  }

  return (
    <div className="panel">

      <h1>Submission Management</h1>

      <p>
        Record and manage student assignment submissions
      </p>

      {/* Submission Form */}
      <div className="student-form">

        <h2>
          {editingId
            ? 'Update Submission'
            : 'Record New Submission'}
        </h2>

        <form onSubmit={handleSubmit}>

          <div className="form-grid">

            {/* Student Selection */}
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

            {/* Assignment Selection */}
            <select
              name="assignment_id"
              value={form.assignment_id}
              onChange={handleChange}
              required
              disabled={Boolean(editingId)}
            >
              <option value="">Select Assignment</option>

              {assignments.map(assignment => (
                <option
                  key={assignment.assignment_id}
                  value={assignment.assignment_id}
                >
                  {assignment.title}
                </option>
              ))}
            </select>

            {/* Date Only */}
            <input
              type="date"
              name="submitted_at"
              value={form.submitted_at}
              onChange={handleChange}
            />

            {/* Submission Status */}
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              required
            >
              <option value="Submitted">Submitted</option>
              <option value="Late">Late</option>
              <option value="Missing">Missing</option>
            </select>

            {/* Marks */}
            <input
              type="number"
              name="marks_obtained"
              placeholder="Marks Obtained (Optional)"
              min="0"
              step="any"
              value={form.marks_obtained}
              onChange={handleChange}
            />

          </div>

          <button type="submit">
            {editingId
              ? 'Update Submission'
              : 'Save Submission'}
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

      {/* Success Message */}
      {message && (
        <p className="success-message">
          {message}
        </p>
      )}

      {/* Error Message */}
      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {/* Submission Records */}
      <h2>
        Student Submissions ({submissions.length})
      </h2>

      {loading ? (
        <p>Loading submissions...</p>
      ) : (

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Assignment</th>
                <th>Submitted At</th>
                <th>Status</th>
                <th>Marks</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {submissions.map(submission => (

                <tr key={submission.submission_id}>

                  <td>{submission.submission_id}</td>

                  <td>
                    {getStudentName(submission.student_id)}
                  </td>

                  <td>
                    {getAssignmentName(submission.assignment_id)}
                  </td>

                  <td>
                    {submission.submitted_at
                      ? new Date(
                          submission.submitted_at
                        ).toLocaleString()
                      : '-'}
                  </td>

                  <td>{submission.status}</td>

                  <td>
                    {submission.marks_obtained ?? '-'}
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => handleEdit(submission)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(submission.submission_id)
                      }
                    >
                      Delete
                    </button>
                  </td>

                </tr>

              ))}

              {submissions.length === 0 && (
                <tr>
                  <td colSpan="7">
                    No submissions recorded yet.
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

export default Submissions
