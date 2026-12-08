
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Assignments() {
  const currentUser = JSON.parse(
    localStorage.getItem('user') || 'null'
  )

  const isStudent = currentUser?.role === 'student'
  const isStaff = ['admin', 'faculty'].includes(currentUser?.role)

  const [assignments, setAssignments] = useState([])
  const [subjects, setSubjects] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    subject_id: '',
    title: '',
    description: '',
    due_date: '',
    created_by: ''
  }

  const [form, setForm] = useState(emptyForm)

  // Load data according to user role
  const fetchData = useCallback(async () => {
    setLoading(true)

    try {
      if (isStaff) {
        const [assignmentResponse, subjectResponse] =
          await Promise.all([
            api.get('/assignments/'),
            api.get('/subjects/')
          ])

        setAssignments(
          assignmentResponse.data.assignments || []
        )

        setSubjects(
          subjectResponse.data.subjects || []
        )

      } else if (isStudent) {
        if (!currentUser?.student_id) {
          throw new Error('Student ID is unavailable.')
        }

        const [assignmentResponse, submissionResponse] =
          await Promise.all([
            api.get('/assignments/'),
            api.get(
              `/submissions/student/${currentUser.student_id}`
            )
          ])

        setAssignments(
          assignmentResponse.data.assignments || []
        )

        setSubmissions(
          submissionResponse.data.submissions || []
        )

      } else {
        throw new Error('Please log in with a valid account.')
      }

      setError('')

    } catch (err) {
      console.error('Assignment loading error:', err)

      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to load assignments.'
      )
    } finally {
      setLoading(false)
    }
  }, [isStaff, isStudent, currentUser?.student_id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData()
  }, [fetchData])

  // Form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Create or update assignment
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!isStaff) return

    setMessage('')
    setError('')

    const assignmentData = {
      subject_id: Number(form.subject_id),
      title: form.title,
      description: form.description || null,
      due_date: form.due_date || null,
      created_by: form.created_by
        ? Number(form.created_by)
        : null
    }

    try {
      if (editingId) {
        await api.put(
          `/assignments/${editingId}`,
          assignmentData
        )

        setMessage('Assignment updated successfully!')

      } else {
        await api.post('/assignments/', assignmentData)

        setMessage('Assignment created successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to save assignment.'
      )
    }
  }

  // Edit assignment
  const handleEdit = (assignment) => {
    if (!isStaff) return

    setEditingId(assignment.assignment_id)

    setForm({
      subject_id: String(assignment.subject_id),
      title: assignment.title,
      description: assignment.description || '',
      due_date: assignment.due_date
        ? String(assignment.due_date).slice(0, 10)
        : '',
      created_by: assignment.created_by
        ? String(assignment.created_by)
        : ''
    })

    setMessage('')
    setError('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Delete assignment
  const handleDelete = async (id) => {
    if (!isStaff) return

    if (!window.confirm(
      'Are you sure you want to delete this assignment?'
    )) {
      return
    }

    setMessage('')
    setError('')

    try {
      await api.delete(`/assignments/${id}`)

      setMessage('Assignment deleted successfully!')

      await fetchData()

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete assignment.'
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

  // Find subject name
  const getSubjectName = (id) => {
    const subject = subjects.find(
      s => s.subject_id === Number(id)
    )

    return subject
      ? subject.subject_name
      : `Subject ${id}`
  }

  // Find student's submission status
  const getSubmission = (assignmentId) => {
    return submissions.find(
      item => Number(item.assignment_id) === Number(assignmentId)
    )
  }

  return (
    <div className="panel">

      {/* Staff Assignment Management */}
      {isStaff && (
        <>
          <h1>Assignment Management</h1>

          <p>Create and manage academic assignments.</p>

          <div className="student-form">

            <h2>
              {editingId
                ? 'Update Assignment'
                : 'Create New Assignment'}
            </h2>

            <form onSubmit={handleSubmit}>

              <div className="form-grid">

                <select
                  name="subject_id"
                  value={form.subject_id}
                  onChange={handleChange}
                  required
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

                <input
                  type="text"
                  name="title"
                  placeholder="Assignment Title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength="150"
                  required
                />

                <input
                  type="date"
                  name="due_date"
                  value={form.due_date}
                  onChange={handleChange}
                />

                <input
                  type="number"
                  name="created_by"
                  placeholder="Created By User ID (Optional)"
                  min="1"
                  value={form.created_by}
                  onChange={handleChange}
                />

              </div>

              <textarea
                name="description"
                placeholder="Assignment Description"
                value={form.description}
                onChange={handleChange}
                rows="4"
              />

              <button type="submit">
                {editingId
                  ? 'Update Assignment'
                  : 'Create Assignment'}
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

          <h2>
            Registered Assignments ({assignments.length})
          </h2>
        </>
      )}

      {/* Student Assignment View */}
      {isStudent && (
        <>
          <h1>My Assignments</h1>

          <p>
            View your available assignments, instructions,
            deadlines and submission status.
          </p>

          <h2>
            Available Assignments ({assignments.length})
          </h2>
        </>
      )}

      {/* Messages */}
      {message && (
        <p className="success-message">{message}</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* Assignment List */}
      {loading ? (
        <p>Loading assignments...</p>
      ) : (
        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Subject</th>
                <th>Title</th>
                <th>Description</th>
                <th>Due Date</th>

                {isStudent && (
                  <th>Submission Status</th>
                )}

                {isStaff && (
                  <th>Actions</th>
                )}
              </tr>
            </thead>

            <tbody>

              {assignments.map(assignment => {
                const submission = getSubmission(
                  assignment.assignment_id
                )

                return (
                  <tr key={assignment.assignment_id}>

                    <td>{assignment.assignment_id}</td>

                    <td>
                      {isStaff
                        ? getSubjectName(assignment.subject_id)
                        : `Subject ${assignment.subject_id}`}
                    </td>

                    <td>{assignment.title}</td>

                    <td>
                      {assignment.description || '-'}
                    </td>

                    <td>
                      {assignment.due_date
                        ? String(assignment.due_date).slice(0, 10)
                        : '-'}
                    </td>

                    {isStudent && (
                      <td>
                        {submission
                          ? submission.status
                          : 'Not submitted'}
                      </td>
                    )}

                    {isStaff && (
                      <td>
                        <button
                          type="button"
                          onClick={() => handleEdit(assignment)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(assignment.assignment_id)
                          }
                        >
                          Delete
                        </button>
                      </td>
                    )}

                  </tr>
                )
              })}

              {assignments.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    No assignments available.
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

export default Assignments
