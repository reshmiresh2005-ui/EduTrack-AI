
import { useEffect, useState } from 'react'
import api from '../services/api'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

function StudentReport() {
  const currentUser = JSON.parse(
    localStorage.getItem('user') || 'null'
  )

  const isStudent = currentUser?.role === 'student'
  const isStaff = ['admin', 'faculty'].includes(currentUser?.role)

  const [students, setStudents] = useState([])

  const [selectedId, setSelectedId] = useState(
    isStudent && currentUser?.student_id
      ? String(currentUser.student_id)
      : ''
  )

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)

  const [error, setError] = useState(() => {
    if (!isStudent && !isStaff) {
      return 'Please log in with a valid account.'
    }

    if (isStudent && !currentUser?.student_id) {
      return 'Student account information is unavailable.'
    }

    return ''
  })

  // Load students for Admin and Faculty.
  // Students automatically use their own student ID.
  useEffect(() => {
    if (!isStaff) return

    let isActive = true

    const loadStudents = async () => {
      try {
        const response = await api.get('/students/')

        if (isActive) {
          setStudents(response.data.students || [])
        }
      } catch (err) {
        if (isActive) {
          setError(
            err.response?.data?.detail ||
            'Unable to load students.'
          )
        }
      }
    }

    loadStudents()

    return () => {
      isActive = false
    }
  }, [isStaff])

  // Generate student academic report
  const generateReport = async () => {
    if (!selectedId) {
      setError('Student information is not available.')
      return
    }

    setLoading(true)
    setError('')
    setReport(null)

    try {
      const [
        attendanceResponse,
        marksResponse,
        submissionResponse,
        predictionResponse,
        subjectResponse,
        assignmentResponse,
        studentResponse
      ] = await Promise.all([
        api.get(`/attendance/student/${selectedId}`),
        api.get(`/marks/student/${selectedId}`),
        api.get(`/submissions/student/${selectedId}`),
        api.get(`/predictions/student/${selectedId}`),
        api.get('/subjects/'),
        api.get('/assignments/'),
        api.get(`/students/${selectedId}`)
      ])

      const student = studentResponse.data

      setReport({
        student,
        attendance: attendanceResponse.data.attendance || [],
        marks: marksResponse.data.marks || [],
        submissions: submissionResponse.data.submissions || [],
        predictions: predictionResponse.data.predictions || [],
        subjects: subjectResponse.data.subjects || [],
        assignments: assignmentResponse.data.assignments || []
      })

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to generate student report. Please check the API.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Attendance calculations
  const totalSessions = report?.attendance.length || 0

  const attendedSessions = report
    ? report.attendance.filter(
        item =>
          item.status === 'Present' ||
          item.status === 'Late'
      ).length
    : 0

  const attendancePercentage = totalSessions > 0
    ? (attendedSessions / totalSessions) * 100
    : 0

  // Marks calculations
  const totalObtained = report
    ? report.marks.reduce(
        (sum, item) =>
          sum + Number(item.marks_obtained || 0),
        0
      )
    : 0

  const totalMaximum = report
    ? report.marks.reduce(
        (sum, item) =>
          sum + Number(item.max_marks || 0),
        0
      )
    : 0

  const averageMarks = totalMaximum > 0
    ? (totalObtained / totalMaximum) * 100
    : 0

  // Find subject name using subject ID
  const getSubjectName = (id) => {
    const subject = report?.subjects.find(
      item => Number(item.subject_id) === Number(id)
    )

    return subject
      ? subject.subject_name
      : `Subject ${id}`
  }

  // Find assignment name using assignment ID
  const getAssignmentName = (id) => {
    const assignment = report?.assignments.find(
      item => Number(item.assignment_id) === Number(id)
    )

    return assignment
      ? assignment.title
      : `Assignment ${id}`
  }

  // Risk level colors
  const getRiskColor = (level) => {
    if (level === 'High') return '#dc2626'
    if (level === 'Medium') return '#d97706'
    return '#16a34a'
  }

  // Latest prediction
  const latestPrediction = report?.predictions?.length
    ? [...report.predictions].sort(
        (a, b) =>
          new Date(b.predicted_at || 0) -
          new Date(a.predicted_at || 0)
      )[0]
    : null

  // Subject-wise performance chart
  const subjectChartData = report
    ? Object.values(
        report.marks.reduce((groups, item) => {
          const name = getSubjectName(item.subject_id)

          if (!groups[name]) {
            groups[name] = {
              subject: name,
              obtained: 0,
              maximum: 0
            }
          }

          groups[name].obtained += Number(
            item.marks_obtained || 0
          )

          groups[name].maximum += Number(
            item.max_marks || 0
          )

          return groups
        }, {})
      ).map(item => ({
        subject: item.subject,
        percentage: item.maximum > 0
          ? Number(
              (
                item.obtained /
                item.maximum *
                100
              ).toFixed(2)
            )
          : 0
      }))
    : []

  // Attendance chart
  const attendanceChartData = report
    ? ['Present', 'Late', 'Absent'].map(status => ({
        name: status,
        value: report.attendance.filter(
          item => item.status === status
        ).length
      })).filter(item => item.value > 0)
    : []

  // Assignment chart
  const submissionChartData = report
    ? ['Submitted', 'Late', 'Missing'].map(status => ({
        name: status,
        value: report.submissions.filter(
          item => item.status === status
        ).length
      })).filter(item => item.value > 0)
    : []

  const attendanceColors = {
    Present: '#16a34a',
    Late: '#f59e0b',
    Absent: '#dc2626'
  }

  const submissionColors = {
    Submitted: '#16a34a',
    Late: '#f59e0b',
    Missing: '#dc2626'
  }

  return (
    <div className="panel">

      <h1>Student Academic Performance Report</h1>

      <p>
        View individual student attendance, marks,
        assignments and AI risk predictions.
      </p>

      {/* Student Selection */}
      <div className="student-form">

        {isStaff ? (
          <>
            <h2>Select Student</h2>

            <div className="form-grid">
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value)
                  setReport(null)
                  setError('')
                }}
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
            </div>
          </>
        ) : (
          <h2>My Academic Report</h2>
        )}

        <button
          type="button"
          onClick={generateReport}
          disabled={loading || !selectedId}
        >
          {loading
            ? 'Generating Report...'
            : 'Generate Student Report'}
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* Report */}
      {report && (
        <>

          {/* Student Details */}
          <div className="student-form">

            <h2>Student Details</h2>

            <p>
              <strong>Name:</strong>{' '}
              {report.student?.full_name || 'Not available'}
            </p>

            <p>
              <strong>Register Number:</strong>{' '}
              {report.student?.register_number || 'Not available'}
            </p>

            <p>
              <strong>Email:</strong>{' '}
              {report.student?.email || 'Not available'}
            </p>

            <p>
              <strong>Department:</strong>{' '}
              {report.student?.department || 'Not available'}
            </p>

            <p>
              <strong>Semester:</strong>{' '}
              {report.student?.semester || 'Not available'}
            </p>

          </div>

          {/* Academic Summary */}
          <h2>Academic Summary</h2>

          <div className="dashboard-grid">

            <div className="dashboard-card">
              <h3>Attendance</h3>
              <h2>{attendancePercentage.toFixed(2)}%</h2>
            </div>

            <div className="dashboard-card">
              <h3>Average Marks</h3>
              <h2>{averageMarks.toFixed(2)}%</h2>
            </div>

            <div className="dashboard-card">
              <h3>Attendance Sessions</h3>
              <h2>{totalSessions}</h2>
            </div>

            <div className="dashboard-card">
              <h3>Assignments Submitted</h3>
              <h2>
                {report.submissions.filter(
                  item =>
                    item.status === 'Submitted' ||
                    item.status === 'Late'
                ).length}
              </h2>
            </div>

          </div>

          {/* Academic Charts */}
          <h2>Academic Performance Charts</h2>

          <div className="report-charts">

            {/* Subject Performance */}
            <div className="report-chart-card">

              <h3>Subject-wise Performance</h3>

              {subjectChartData.length > 0 ? (

                <ResponsiveContainer width="100%" height={280}>

                  <BarChart data={subjectChartData}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      dataKey="subject"
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={65}
                    />

                    <YAxis domain={[0, 100]} />

                    <Tooltip />

                    <Legend />

                    <Bar
                      dataKey="percentage"
                      name="Marks Percentage"
                      fill="#2563eb"
                      radius={[6, 6, 0, 0]}
                    />

                  </BarChart>

                </ResponsiveContainer>

              ) : (
                <p>No marks available for this chart.</p>
              )}

            </div>

            {/* Attendance Overview */}
            <div className="report-chart-card">

              <h3>Attendance Overview</h3>

              {attendanceChartData.length > 0 ? (

                <ResponsiveContainer width="100%" height={280}>

                  <PieChart>

                    <Pie
                      data={attendanceChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >

                      {attendanceChartData.map(item => (
                        <Cell
                          key={item.name}
                          fill={attendanceColors[item.name]}
                        />
                      ))}

                    </Pie>

                    <Tooltip />
                    <Legend />

                  </PieChart>

                </ResponsiveContainer>

              ) : (
                <p>No attendance available for this chart.</p>
              )}

            </div>

            {/* Assignment Status */}
            <div className="report-chart-card">

              <h3>Assignment Submission Status</h3>

              {submissionChartData.length > 0 ? (

                <ResponsiveContainer width="100%" height={280}>

                  <BarChart data={submissionChartData}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="name" />

                    <YAxis allowDecimals={false} />

                    <Tooltip />

                    <Bar
                      dataKey="value"
                      name="Assignments"
                      radius={[6, 6, 0, 0]}
                    >

                      {submissionChartData.map(item => (
                        <Cell
                          key={item.name}
                          fill={submissionColors[item.name]}
                        />
                      ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              ) : (
                <p>No assignment submissions available.</p>
              )}

            </div>

          </div>

          {/* Subject-wise Marks Table */}
          <h2>Subject-wise Marks</h2>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Assessment</th>
                  <th>Marks Obtained</th>
                  <th>Maximum Marks</th>
                  <th>Percentage</th>
                </tr>
              </thead>

              <tbody>

                {report.marks.map(item => (

                  <tr key={item.mark_id}>

                    <td>{getSubjectName(item.subject_id)}</td>

                    <td>{item.assessment_name}</td>

                    <td>{item.marks_obtained}</td>

                    <td>{item.max_marks}</td>

                    <td>
                      {Number(item.max_marks) > 0
                        ? (
                            Number(item.marks_obtained) /
                            Number(item.max_marks) * 100
                          ).toFixed(2) + '%'
                        : 'N/A'}
                    </td>

                  </tr>

                ))}

                {report.marks.length === 0 && (
                  <tr>
                    <td colSpan="5">
                      No marks records found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

          {/* Attendance Records */}
          <h2>Attendance Records</h2>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Session</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {report.attendance.map(item => (

                  <tr key={item.attendance_id}>

                    <td>{getSubjectName(item.subject_id)}</td>

                    <td>
                      {String(item.attendance_date).slice(0, 10)}
                    </td>

                    <td>{item.session_no}</td>

                    <td>{item.status}</td>

                  </tr>

                ))}

                {report.attendance.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      No attendance records found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

          {/* Assignment Submissions */}
          <h2>Assignment Submissions</h2>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Status</th>
                  <th>Submitted At</th>
                  <th>Marks</th>
                </tr>
              </thead>

              <tbody>

                {report.submissions.map(item => (

                  <tr key={item.submission_id}>

                    <td>{getAssignmentName(item.assignment_id)}</td>

                    <td>{item.status}</td>

                    <td>
                      {item.submitted_at
                        ? String(item.submitted_at).replace('T', ' ')
                        : 'Not available'}
                    </td>

                    <td>
                      {item.marks_obtained ?? 'Not graded'}
                    </td>

                  </tr>

                ))}

                {report.submissions.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      No submission records found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

          {/* Latest AI Prediction */}
          <h2>Latest AI Risk Prediction</h2>

          {latestPrediction ? (

            <div className="student-form">

              <h3
                style={{
                  color: getRiskColor(latestPrediction.risk_level)
                }}
              >
                {latestPrediction.risk_level} Risk
              </h3>

              <p>
                <strong>Risk Score:</strong>{' '}
                {latestPrediction.risk_score}/100
              </p>

              <p>
                <strong>Model:</strong>{' '}
                {latestPrediction.model_version}
              </p>

              <p>
                <strong>Prediction Date:</strong>{' '}
                {String(
                  latestPrediction.predicted_at || 'Not available'
                ).slice(0, 10)}
              </p>

              <p>
                <em>
                  This AI prediction is an early-warning indicator,
                  not a certainty about academic performance.
                </em>
              </p>

            </div>

          ) : (

            <p>
              No AI prediction available for this student yet.
            </p>

          )}

        </>
      )}

    </div>
  )
}

export default StudentReport
