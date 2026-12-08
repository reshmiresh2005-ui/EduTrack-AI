
import { useEffect, useState } from 'react'
import './App.css'
import api from './services/api'

function App() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchStudents() {
      try {
        const response = await api.get('/students/')
        setStudents(response.data.students)
      } catch (err) {
        console.error('Student API error:', err)
        setError(
          'Unable to load student records. Check whether the backend is running.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchStudents()
  }, [])

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>🎓 EduTrack AI</h2>
        <p className="menu-title">MAIN MENU</p>
        <a className="active">▦ Dashboard</a>
        <a>👨‍🎓 Students</a>
        <a>📚 Subjects</a>
        <a>📅 Attendance</a>
        <a>📝 Marks</a>
        <a>📋 Assignments</a>
        <a>🤖 Risk Prediction</a>
        <div className="sidebar-bottom">
          Academic Performance System
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome to EduTrack AI Academic Management System</p>
          </div>
          <div className="profile">Admin 👤</div>
        </header>

        <section className="cards">
          <div className="card">
            <p>Total Students</p>
            <h2>{loading ? '...' : students.length}</h2>
            <span>Registered students</span>
          </div>

          <div className="card">
            <p>Total Subjects</p>
            <h2>4</h2>
            <span>Available subjects</span>
          </div>

          <div className="card">
            <p>Attendance</p>
            <h2>85%</h2>
            <span>Demo display</span>
          </div>

          <div className="card">
            <p>Average Marks</p>
            <h2>78%</h2>
            <span>Demo display</span>
          </div>
        </section>

        <section className="content">
          <div className="panel">
            <h2>Student Records</h2>
            <p>Live student information from MySQL database</p>

            {loading && <p>Loading student records...</p>}

            {error && <p>{error}</p>}

            {!loading && !error && (
              <div className="student-list">
                {students.map((student) => (
                  <div className="student-item" key={student.student_id}>
                    <div>
                      <strong>{student.full_name}</strong>
                      <p>{student.register_number}</p>
                    </div>
                    <span>Semester {student.semester}</span>
                  </div>
                ))}

                {students.length === 0 && (
                  <p>No student records found.</p>
                )}
              </div>
            )}
          </div>

          <div className="panel">
            <h2>AI Risk Prediction</h2>
            <p>Student academic risk monitoring</p>

            <div className="risk">
              <span>Low Risk</span>
              <strong>85%</strong>
            </div>
            <div className="risk">
              <span>Medium Risk</span>
              <strong>10%</strong>
            </div>
            <div className="risk">
              <span>High Risk</span>
              <strong>5%</strong>
            </div>
            <p>Demo display only</p>
          </div>
        </section>

        <footer>
          © 2026 EduTrack AI | Student Academic Performance System
        </footer>
      </main>
    </div>
  )
}

export default App
