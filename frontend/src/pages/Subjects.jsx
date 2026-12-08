
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Subjects() {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    subject_code: '',
    subject_name: '',
    department: 'AI&DS',
    semester: 1
  }

  const [form, setForm] = useState(emptyForm)

  const fetchSubjects = useCallback(async () => {
    try {
      const response = await api.get('/subjects/')
      setSubjects(response.data.subjects || [])
      setError('')
    } catch {
      setError('Unable to load subjects.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSubjects()
  }, [fetchSubjects])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    const subjectData = {
      ...form,
      semester: Number(form.semester)
    }

    try {
      if (editingId) {
        await api.put(`/subjects/${editingId}`, subjectData)
        setMessage('Subject updated successfully!')
      } else {
        await api.post('/subjects/', subjectData)
        setMessage('Subject added successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)
      await fetchSubjects()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to save subject.'
      )
    }
  }

  const handleEdit = (subject) => {
    setEditingId(subject.subject_id)
    setForm({
      subject_code: subject.subject_code,
      subject_name: subject.subject_name,
      department: subject.department,
      semester: subject.semester
    })
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (subjectId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this subject?'
    )

    if (!confirmed) return

    setMessage('')
    setError('')

    try {
      await api.delete(`/subjects/${subjectId}`)
      setMessage('Subject deleted successfully!')
      await fetchSubjects()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete subject. It may be linked to attendance, marks or assignments.'
      )
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
    setError('')
  }

  return (
    <div className="panel">
      <h1>Subject Management</h1>
      <p>Add, view, update and delete academic subjects</p>

      <div className="student-form">
        <h2>{editingId ? 'Update Subject' : 'Add New Subject'}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <input
              type="text"
              name="subject_code"
              placeholder="Subject Code (Example: AI805)"
              value={form.subject_code}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="subject_name"
              placeholder="Subject Name"
              value={form.subject_name}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="department"
              placeholder="Department"
              value={form.department}
              onChange={handleChange}
              required
            />

            <select
              name="semester"
              value={form.semester}
              onChange={handleChange}
              required
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map(number => (
                <option key={number} value={number}>
                  Semester {number}
                </option>
              ))}
            </select>
          </div>

          <button type="submit">
            {editingId ? 'Update Subject' : 'Add Subject'}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel
            </button>
          )}
        </form>
      </div>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      <h2>Registered Subjects ({subjects.length})</h2>

      {loading ? (
        <p>Loading subjects...</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {subjects.map(subject => (
                <tr key={subject.subject_id}>
                  <td>{subject.subject_id}</td>
                  <td>{subject.subject_code}</td>
                  <td>{subject.subject_name}</td>
                  <td>{subject.department}</td>
                  <td>{subject.semester}</td>
                  <td>
                    <button onClick={() => handleEdit(subject)}>
                      Edit
                    </button>

                    <button onClick={() => handleDelete(subject.subject_id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {subjects.length === 0 && (
                <tr>
                  <td colSpan="6">No subjects registered yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Subjects
