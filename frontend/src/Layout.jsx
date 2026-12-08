
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import './App.css'

function Layout() {
  const navigate = useNavigate()

  // Get logged-in user
  const user = JSON.parse(
    localStorage.getItem('user') || 'null'
  )

  const role = user?.role

  // Admin menu
  const adminMenu = [
    { path: '/', label: '▦ Dashboard', end: true },
    { path: '/students', label: '👨‍🎓 Students' },
    { path: '/faculty-management', label: '👩‍🏫 Faculty Management' },
    { path: '/subjects', label: '📚 Subjects' },
    { path: '/attendance', label: '📅 Attendance' },
    { path: '/marks', label: '📝 Marks' },
    { path: '/assignments', label: '📋 Assignments' },
    { path: '/submissions', label: '📥 Submissions' },
    { path: '/predictions', label: '🤖 Risk Prediction' },
    { path: '/student-report', label: '📊 Student Report' }
  ]

  // Faculty menu
  const facultyMenu = [
    { path: '/', label: '▦ Dashboard', end: true },
    { path: '/students', label: '👨‍🎓 Students' },
    { path: '/subjects', label: '📚 Subjects' },
    { path: '/attendance', label: '📅 Attendance' },
    { path: '/marks', label: '📝 Marks' },
    { path: '/assignments', label: '📋 Assignments' },
    { path: '/submissions', label: '📥 Submissions' },
    { path: '/predictions', label: '🤖 Risk Prediction' },
    { path: '/student-report', label: '📊 Student Report' }
  ]

  // Student menu
  const studentMenu = [
    { path: '/', label: '▦ Dashboard', end: true },
    { path: '/assignments', label: '📋 Assignments' },
    { path: '/student-report', label: '📊 My Academic Report' }
  ]

  // Select menu based on role
  const menuItems =
    role === 'admin'
      ? adminMenu
      : role === 'faculty'
        ? facultyMenu
        : role === 'student'
          ? studentMenu
          : []

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">

      <aside className="sidebar">

        <h2>🎓 EduTrack AI</h2>

        <p className="menu-title">MAIN MENU</p>

        {menuItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
          >
            {item.label}
          </NavLink>
        ))}

        {/* Sidebar bottom section */}
        <div
          className="sidebar-bottom"
          style={{
            marginTop: 'auto',
            padding: '20px 15px',
            width: '100%',
            boxSizing: 'border-box'
          }}
        >

          <p>Academic Performance System</p>

          <p>
            Logged in as: <strong>{role || 'Unknown'}</strong>
          </p>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '10px',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600'
            }}
          >
            🚪 Logout
          </button>

        </div>

      </aside>

      <main className="main">

        <Outlet />

        <footer>
          © 2026 EduTrack AI | Student Academic Performance System
        </footer>

      </main>

    </div>
  )
}

export default Layout
