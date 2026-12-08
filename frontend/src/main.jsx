
/* eslint-disable react-refresh/only-export-components */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet
} from 'react-router-dom'

import Layout from './Layout'

import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Subjects from './pages/Subjects'
import Attendance from './pages/Attendance'
import Marks from './pages/Marks'
import Assignments from './pages/Assignments'
import Submissions from './pages/Submissions'
import RiskPrediction from './pages/RiskPrediction'
import StudentReport from './pages/StudentReport'
import FacultyManagement from './pages/FacultyManagement'
import Login from './pages/Login'

import './index.css'

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

function ProtectedRoute() {
  const token =
    localStorage.getItem('access_token') ||
    localStorage.getItem('token')

  const user = getCurrentUser()

  if (!token || !user || !user.role) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function RoleRoute({ allowedRoles }) {
  const user = getCurrentUser()

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />

            <Route element={<RoleRoute allowedRoles={['admin']} />}>
              <Route
                path="faculty-management"
                element={<FacultyManagement />}
              />
            </Route>

            <Route
              element={
                <RoleRoute allowedRoles={['admin', 'faculty']} />
              }
            >
              <Route path="students" element={<Students />} />
              <Route path="subjects" element={<Subjects />} />
              <Route path="attendance" element={<Attendance />} />
              <Route path="marks" element={<Marks />} />
              <Route path="submissions" element={<Submissions />} />
              <Route path="predictions" element={<RiskPrediction />} />
            </Route>

            <Route
              element={
                <RoleRoute
                  allowedRoles={['admin', 'faculty', 'student']}
                />
              }
            >
              <Route path="assignments" element={<Assignments />} />
              <Route path="student-report" element={<StudentReport />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
)
