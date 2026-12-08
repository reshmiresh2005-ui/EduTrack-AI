
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.attendance_schema import (
    AttendanceCreate,
    AttendanceUpdate
)
from app.security import require_role, get_current_user

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


# POST: Record student attendance (Admin and Faculty)
@router.post("/")
def create_attendance(
    attendance: AttendanceCreate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            student = connection.execute(
                text("SELECT student_id FROM students WHERE student_id = :id"),
                {"id": attendance.student_id}
            ).fetchone()

            if student is None:
                raise HTTPException(404, "Student not found")

            subject = connection.execute(
                text("SELECT subject_id FROM subjects WHERE subject_id = :id"),
                {"id": attendance.subject_id}
            ).fetchone()

            if subject is None:
                raise HTTPException(404, "Subject not found")

            result = connection.execute(
                text("""
                    INSERT INTO attendance
                    (student_id, subject_id, attendance_date, session_no, status)
                    VALUES
                    (:student_id, :subject_id, :attendance_date, :session_no, :status)
                """),
                attendance.model_dump()
            )

        return {
            "message": "Attendance recorded successfully",
            "attendance_id": result.lastrowid
        }

    except HTTPException:
        raise
    except Exception as error:
        if "Duplicate entry" in str(error):
            raise HTTPException(409, "Attendance already recorded for this session")
        raise HTTPException(500, "Could not record attendance")


# GET: View all attendance (Admin and Faculty)
@router.get("/")
def get_attendance(
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT * FROM attendance ORDER BY attendance_id")
            )

            records = [
                dict(row._mapping) for row in result.fetchall()
            ]

        return {
            "total_records": len(records),
            "attendance": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve attendance")


# GET: View attendance by student
# Admin and Faculty can view any student.
# Students can view only their own records.
@router.get("/student/{student_id}")
def get_student_attendance(
    student_id: int,
    current_user: dict = Depends(get_current_user)
):
    role = current_user["role"]

    if role not in ("admin", "faculty", "student"):
        raise HTTPException(403, "Access denied")

    if role == "student" and current_user["student_id"] != student_id:
        raise HTTPException(403, "You can only view your own attendance")

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM attendance
                    WHERE student_id = :student_id
                    ORDER BY attendance_date
                """),
                {"student_id": student_id}
            )

            records = [
                dict(row._mapping) for row in result.fetchall()
            ]

        return {
            "student_id": student_id,
            "total_records": len(records),
            "attendance": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve student attendance")


# PUT: Update attendance (Admin and Faculty)
@router.put("/{attendance_id}")
def update_attendance(
    attendance_id: int,
    attendance: AttendanceUpdate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            existing = connection.execute(
                text("""
                    SELECT attendance_id FROM attendance
                    WHERE attendance_id = :id
                """),
                {"id": attendance_id}
            ).fetchone()

            if existing is None:
                raise HTTPException(404, "Attendance record not found")

            connection.execute(
                text("""
                    UPDATE attendance
                    SET attendance_date = :attendance_date,
                        session_no = :session_no,
                        status = :status
                    WHERE attendance_id = :attendance_id
                """),
                {
                    **attendance.model_dump(),
                    "attendance_id": attendance_id
                }
            )

        return {
            "message": "Attendance updated successfully",
            "attendance_id": attendance_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not update attendance")


# DELETE: Delete attendance (Admin only)
@router.delete("/{attendance_id}")
def delete_attendance(
    attendance_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    DELETE FROM attendance
                    WHERE attendance_id = :id
                """),
                {"id": attendance_id}
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Attendance record not found")

        return {
            "message": "Attendance deleted successfully",
            "attendance_id": attendance_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not delete attendance")
