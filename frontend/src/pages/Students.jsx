
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Students() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    register_number: '',
    full_name: '',
    email: '',
    department: '',
    semester: 1
  }

  const [form, setForm] = useState(emptyForm)

  const fetchStudents = useCallback(async () => {
    try {
      const response = await api.get('/students/')
      setStudents(response.data.students || [])
      setError('')
    } catch {
      setError('Unable to load students.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudents()
  }, [fetchStudents])

  function handleChange(event) {
    const { name, value } = event.target
    setForm({
      ...form,
      [name]: name === 'semester' ? Number(value) : value
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, form)
        setMessage('Student updated successfully!')
      } else {
        await api.post('/students/', form)
        setMessage('Student added successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)
      await fetchStudents()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to save student details.'
      )
    }
  }

  function handleEdit(student) {
    setEditingId(student.student_id)
    setForm({
      register_number: student.register_number,
      full_name: student.full_name,
      email: student.email || '',
      department: student.department || '',
      semester: student.semester
    })
    setMessage('')
    setError('')
  }

  async function handleDelete(studentId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this student?'
    )

    if (!confirmed) return

    try {
      await api.delete(`/students/${studentId}`)
      setMessage('Student deleted successfully!')
      await fetchStudents()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to delete student.'
      )
    }
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  return (
    <div className="panel">
      <h1>Student Management</h1>
      <p>Add, view, update and delete student records</p>

      <form className="student-form" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit Student' : 'Add New Student'}</h2>

        <div className="form-grid">
          <input
            name="register_number"
            placeholder="Register Number"
            value={form.register_number}
            onChange={handleChange}
            required
            maxLength={30}
          />

          <input
            name="full_name"
            placeholder="Full Name"
            value={form.full_name}
            onChange={handleChange}
            required
            maxLength={100}
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <input
            name="department"
            placeholder="Department"
            value={form.department}
            onChange={handleChange}
            required
            maxLength={50}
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

        <button type="submit" className="primary-button">
          {editingId ? 'Update Student' : 'Add Student'}
        </button>

        {editingId && (
          <button
            type="button"
            className="cancel-button"
            onClick={cancelEdit}
          >
            Cancel
          </button>
        )}
      </form>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      <h2>Registered Students ({students.length})</h2>

      {loading ? (
        <p>Loading students...</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Register Number</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {students.map(student => (
                <tr key={student.student_id}>
                  <td>{student.student_id}</td>
                  <td>{student.register_number}</td>
                  <td>{student.full_name}</td>
                  <td>{student.email}</td>
                  <td>{student.department}</td>
                  <td>{student.semester}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleEdit(student)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(student.student_id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {students.length === 0 && <p>No students found.</p>}
        </div>
      )}
    </div>
  )
}

export default Students
