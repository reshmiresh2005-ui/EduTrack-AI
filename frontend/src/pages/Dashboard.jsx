
import { useEffect, useState } from 'react'
import api from '../services/api'

// Safely get logged-in user
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

function Dashboard() {
  const currentUser = getCurrentUser()

  const role = currentUser?.role
  const isStudent = role === 'student'
  const isStaff = role === 'admin' || role === 'faculty'

  const [data, setData] = useState({
    students: [],
    subjects: [],
    attendance: [],
    marks: [],
    assignments: [],
    submissions: [],
    predictions: []
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load dashboard information according to user role
  useEffect(() => {
    let isActive = true

    async function fetchDashboard() {
      try {
        if (!currentUser || !role) {
          throw new Error('Please log in again.')
        }

        if (isStudent) {
          const studentId = currentUser.student_id

          if (!studentId) {
            throw new Error('Student ID is not available.')
          }

          // Student can access only their own academic records
          const responses = await Promise.all([
            api.get(`/attendance/student/${studentId}`),
            api.get(`/marks/student/${studentId}`),
            api.get('/assignments/'),
            api.get(`/submissions/student/${studentId}`),
            api.get(`/predictions/student/${studentId}`)
          ])

          if (!isActive) return

          setData({
            students: [],
            subjects: [],
            attendance: responses[0].data.attendance || [],
            marks: responses[1].data.marks || [],
            assignments: responses[2].data.assignments || [],
            submissions: responses[3].data.submissions || [],
            predictions: responses[4].data.predictions || []
          })

        } else if (isStaff) {

          // Admin and Faculty dashboard information
          const responses = await Promise.all([
            api.get('/students/'),
            api.get('/subjects/'),
            api.get('/attendance/'),
            api.get('/marks/'),
            api.get('/assignments/'),
            api.get('/submissions/'),
            api.get('/predictions/')
          ])

          if (!isActive) return

          setData({
            students: responses[0].data.students || [],
            subjects: responses[1].data.subjects || [],
            attendance: responses[2].data.attendance || [],
            marks: responses[3].data.marks || [],
            assignments: responses[4].data.assignments || [],
            submissions: responses[5].data.submissions || [],
            predictions: responses[6].data.predictions || []
          })

        } else {
          throw new Error('Invalid user role. Please log in again.')
        }

      } catch (err) {
        console.error('Dashboard error:', err)

        if (isActive) {
          setError(
            err.response?.data?.detail ||
            err.message ||
            'Unable to load dashboard information.'
          )
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    fetchDashboard()

    return () => {
      isActive = false
    }
  }, [currentUser, role, isStudent, isStaff])

  // Average marks calculation
  const totalObtained = data.marks.reduce(
    (total, item) =>
      total + Number(item.marks_obtained || 0),
    0
  )

  const totalMaximum = data.marks.reduce(
    (total, item) =>
      total + Number(item.max_marks || 0),
    0
  )

  const averageMarks = totalMaximum > 0
    ? ((totalObtained / totalMaximum) * 100).toFixed(1)
    : '0.0'

  // Attendance calculation
  const attendedSessions = data.attendance.filter(
    item =>
      item.status === 'Present' ||
      item.status === 'Late'
  ).length

  const attendancePercentage = data.attendance.length > 0
    ? (
        attendedSessions / data.attendance.length * 100
      ).toFixed(1)
    : '0.0'

  // AI risk calculation
  const lowRisk = data.predictions.filter(
    item => item.risk_level === 'Low'
  ).length

  const mediumRisk = data.predictions.filter(
    item => item.risk_level === 'Medium'
  ).length

  const highRisk = data.predictions.filter(
    item => item.risk_level === 'High'
  ).length

  // Staff dashboard statistics
  const staffStats = [
    {
      title: 'Total Students',
      value: data.students.length,
      description: 'Registered students',
      icon: '👨‍🎓'
    },
    {
      title: 'Total Subjects',
      value: data.subjects.length,
      description: 'Available subjects',
      icon: '📚'
    },
    {
      title: 'Attendance Records',
      value: data.attendance.length,
      description: 'Recorded sessions',
      icon: '📅'
    },
    {
      title: 'Total Assignments',
      value: data.assignments.length,
      description: 'Created assignments',
      icon: '📋'
    },
    {
      title: 'Average Marks',
      value: `${averageMarks}%`,
      description: 'Average assessment percentage',
      icon: '📝'
    },
    {
      title: 'Submissions',
      value: data.submissions.length,
      description: 'Student submissions',
      icon: '📥'
    }
  ]

  // Student dashboard statistics
  const studentStats = [
    {
      title: 'My Attendance',
      value: `${attendancePercentage}%`,
      description: 'Attendance percentage',
      icon: '📅'
    },
    {
      title: 'My Average Marks',
      value: `${averageMarks}%`,
      description: 'Academic performance',
      icon: '📝'
    },
    {
      title: 'Attendance Sessions',
      value: data.attendance.length,
      description: 'Recorded sessions',
      icon: '📊'
    },
    {
      title: 'Total Assignments',
      value: data.assignments.length,
      description: 'Available assignments',
      icon: '📋'
    },
    {
      title: 'My Submissions',
      value: data.submissions.length,
      description: 'Submitted assignments',
      icon: '📥'
    },
    {
      title: 'My AI Predictions',
      value: data.predictions.length,
      description: 'Recorded risk predictions',
      icon: '🤖'
    }
  ]

  const stats = isStudent ? studentStats : staffStats

  return (
    <>
      {/* Dashboard Header */}
      <header>
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome to EduTrack AI Academic Management System
          </p>
        </div>

        <div className="profile">
          {currentUser?.full_name || 'User'} 👤
          <br />
          <small>{role}</small>
        </div>
      </header>

      {/* Loading */}
      {loading && (
        <p>Loading dashboard information...</p>
      )}

      {/* Error */}
      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* Dashboard Content */}
      {!loading && !error && (
        <>

          {/* Statistics Cards */}
          <section className="cards">

            {stats.map((item, index) => (
              <div className="card" key={index}>
                <p>{item.icon} {item.title}</p>
                <h2>{item.value}</h2>
                <span>{item.description}</span>
              </div>
            ))}

          </section>

          {/* Staff Dashboard */}
          {isStaff && (
            <section className="content">

              {/* Recent Students */}
              <div className="panel">
                <h2>Recent Student Records</h2>
                <p>Latest registered students</p>

                {data.students.length === 0 ? (
                  <p>No students registered yet.</p>
                ) : (
                  [...data.students]
                    .sort(
                      (a, b) => b.student_id - a.student_id
                    )
                    .slice(0, 5)
                    .map(student => (
                      <div
                        className="student-item"
                        key={student.student_id}
                      >
                        <div>
                          <strong>{student.full_name}</strong>
                          <p>{student.register_number}</p>
                        </div>

                        <span>
                          Semester {student.semester}
                        </span>
                      </div>
                    ))
                )}

              </div>

              {/* Risk Summary */}
              <div className="panel">
                <h2>AI Risk Prediction Summary</h2>

                <p>
                  Recorded predictions by risk category
                </p>

                <div className="risk">
                  <span>🟢 Low Risk</span>
                  <strong>{lowRisk}</strong>
                </div>

                <div className="risk">
                  <span>🟠 Medium Risk</span>
                  <strong>{mediumRisk}</strong>
                </div>

                <div className="risk">
                  <span>🔴 High Risk</span>
                  <strong>{highRisk}</strong>
                </div>

                <p>
                  Total predictions: {data.predictions.length}
                </p>

              </div>

            </section>
          )}

          {/* Student Dashboard */}
          {isStudent && (
            <section className="content">

              {/* Academic Overview */}
              <div className="panel">
                <h2>My Academic Overview</h2>

                <p>
                  Here you can monitor your personal academic progress.
                </p>

                <p>
                  <strong>Name:</strong>{' '}
                  {currentUser?.full_name || 'Not available'}
                </p>

                <p>
                  <strong>Attendance:</strong>{' '}
                  {attendancePercentage}%
                </p>

                <p>
                  <strong>Average Marks:</strong>{' '}
                  {averageMarks}%
                </p>

              </div>

              {/* Student Risk Summary */}
              <div className="panel">
                <h2>My AI Risk Summary</h2>

                <div className="risk">
                  <span>🟢 Low Risk</span>
                  <strong>{lowRisk}</strong>
                </div>

                <div className="risk">
                  <span>🟠 Medium Risk</span>
                  <strong>{mediumRisk}</strong>
                </div>

                <div className="risk">
                  <span>🔴 High Risk</span>
                  <strong>{highRisk}</strong>
                </div>

                <p>
                  Total predictions: {data.predictions.length}
                </p>

              </div>

            </section>
          )}

        </>
      )}
    </>
  )
}

export default Dashboard
