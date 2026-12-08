
import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'

function Marks() {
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
    assessment_name: '',
    max_marks: 100,
    marks_obtained: '',
    assessment_date: ''
  }

  const [form, setForm] = useState(emptyForm)

  const fetchData = useCallback(async () => {
    try {
      const [marksResponse, studentsResponse, subjectsResponse] =
        await Promise.all([
          api.get('/marks/'),
          api.get('/students/'),
          api.get('/subjects/')
        ])

      setRecords(marksResponse.data.marks || [])
      setStudents(studentsResponse.data.students || [])
      setSubjects(subjectsResponse.data.subjects || [])
      setError('')
    } catch {
      setError('Unable to load marks, students or subjects.')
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
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    const maxMarks = Number(form.max_marks)
    const obtainedMarks = Number(form.marks_obtained)

    if (obtainedMarks > maxMarks) {
      setError('Marks obtained cannot exceed maximum marks.')
      return
    }

    const markData = {
      student_id: Number(form.student_id),
      subject_id: Number(form.subject_id),
      assessment_name: form.assessment_name,
      max_marks: maxMarks,
      marks_obtained: obtainedMarks,
      assessment_date: form.assessment_date || null
    }

    try {
      if (editingId) {
        await api.put(`/marks/${editingId}`, markData)
        setMessage('Marks updated successfully!')
      } else {
        await api.post('/marks/', markData)
        setMessage('Marks added successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to save marks.'
      )
    }
  }

  const handleEdit = (record) => {
    setEditingId(record.mark_id)

    setForm({
      student_id: String(record.student_id),
      subject_id: String(record.subject_id),
      assessment_name: record.assessment_name,
      max_marks: record.max_marks,
      marks_obtained: record.marks_obtained,
      assessment_date: record.assessment_date
        ? String(record.assessment_date).slice(0, 10)
        : ''
    })

    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete these marks?')) {
      return
    }

    setMessage('')
    setError('')

    try {
      await api.delete(`/marks/${id}`)
      setMessage('Marks deleted successfully!')
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Unable to delete marks.'
      )
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
    setError('')
  }

  const getStudentName = (id) => {
    const student = students.find(s => s.student_id === id)
    return student
      ? `${student.full_name} (${student.register_number})`
      : `Student ${id}`
  }

  const getSubjectName = (id) => {
    const subject = subjects.find(s => s.subject_id === id)
    return subject
      ? subject.subject_name
      : `Subject ${id}`
  }

  return (
    <div className="panel">
      <h1>Marks Management</h1>
      <p>Record and manage student academic marks</p>

      <div className="student-form">
        <h2>{editingId ? 'Update Marks' : 'Add Student Marks'}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <select
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Student</option>
              {students.map(student => (
                <option key={student.student_id} value={student.student_id}>
                  {student.full_name} ({student.register_number})
                </option>
              ))}
            </select>

            <select
              name="subject_id"
              value={form.subject_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Subject</option>
              {subjects.map(subject => (
                <option key={subject.subject_id} value={subject.subject_id}>
                  {subject.subject_name} ({subject.subject_code})
                </option>
              ))}
            </select>

            <input
              type="text"
              name="assessment_name"
              placeholder="Assessment Name"
              value={form.assessment_name}
              onChange={handleChange}
              required
            />

            <input
              type="number"
              name="max_marks"
              placeholder="Maximum Marks"
              min="0.01"
              step="any"
              value={form.max_marks}
              onChange={handleChange}
              required
            />

            <input
              type="number"
              name="marks_obtained"
              placeholder="Marks Obtained"
              min="0"
              step="any"
              value={form.marks_obtained}
              onChange={handleChange}
              required
            />

            <input
              type="date"
              name="assessment_date"
              value={form.assessment_date}
              onChange={handleChange}
            />
          </div>

          <button type="submit">
            {editingId ? 'Update Marks' : 'Save Marks'}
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

      <h2>Registered Marks ({records.length})</h2>

      {loading ? (
        <p>Loading marks...</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Assessment</th>
                <th>Maximum Marks</th>
                <th>Obtained Marks</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {records.map(record => (
                <tr key={record.mark_id}>
                  <td>{record.mark_id}</td>
                  <td>{getStudentName(record.student_id)}</td>
                  <td>{getSubjectName(record.subject_id)}</td>
                  <td>{record.assessment_name}</td>
                  <td>{record.max_marks}</td>
                  <td>{record.marks_obtained}</td>
                  <td>
                    {record.assessment_date
                      ? String(record.assessment_date).slice(0, 10)
                      : '-'}
                  </td>
                  <td>
                    <button onClick={() => handleEdit(record)}>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(record.mark_id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {records.length === 0 && (
                <tr>
                  <td colSpan="8">No marks recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Marks
