
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.student_schema import StudentCreate, StudentUpdate
from app.security import require_role

router = APIRouter(
    prefix="/students",
    tags=["Students"]
)


# GET: View all students (Admin and Faculty only)
@router.get("/")
def get_students(
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT * FROM students")
            )

            students = [
                dict(row._mapping)
                for row in result
            ]

        return {
            "total_students": len(students),
            "students": students
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve students"
        )


# POST: Register a new student (Admin and Faculty only)
@router.post("/")
def create_student(
    student: StudentCreate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO students
                    (register_number, full_name, email, department, semester)
                    VALUES
                    (:register_number, :full_name, :email, :department, :semester)
                """),
                student.model_dump()
            )

            student_id = result.lastrowid

        return {
            "message": "Student registered successfully",
            "student_id": student_id,
            "register_number": student.register_number
        }

    except Exception as error:
        if "Duplicate entry" in str(error):
            raise HTTPException(
                status_code=409,
                detail="Register number or email already exists"
            )

        raise HTTPException(
            status_code=500,
            detail="Could not register student"
        )


# GET: View a student by ID
# Admin and Faculty can view any student.
# Student can view only their own profile.
@router.get("/{student_id}")
def get_student_by_id(
    student_id: int,
    current_user: dict = Depends(
        require_role("admin", "faculty", "student")
    )
):
    if current_user.get("role") == "student":
        if current_user.get("student_id") != student_id:
            raise HTTPException(
                status_code=403,
                detail="You can only view your own profile"
            )

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            )

            student = result.fetchone()

        if student is None:
            raise HTTPException(
                status_code=404,
                detail="Student not found"
            )

        return dict(student._mapping)

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve student"
        )


# PUT: Update student information (Admin and Faculty only)
@router.put("/{student_id}")
def update_student(
    student_id: int,
    student: StudentUpdate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            existing = connection.execute(
                text("""
                    SELECT student_id FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            ).fetchone()

            if existing is None:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found"
                )

            connection.execute(
                text("""
                    UPDATE students
                    SET register_number = :register_number,
                        full_name = :full_name,
                        email = :email,
                        department = :department,
                        semester = :semester
                    WHERE student_id = :student_id
                """),
                {
                    **student.model_dump(),
                    "student_id": student_id
                }
            )

        return {
            "message": "Student updated successfully",
            "student_id": student_id
        }

    except HTTPException:
        raise
    except Exception as error:
        if "Duplicate entry" in str(error):
            raise HTTPException(
                status_code=409,
                detail="Register number or email already exists"
            )

        raise HTTPException(
            status_code=500,
            detail="Could not update student"
        )


# DELETE: Remove a student (Admin only)
@router.delete("/{student_id}")
def delete_student(
    student_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    DELETE FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            )

            if result.rowcount == 0:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found"
                )

        return {
            "message": "Student deleted successfully",
            "student_id": student_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not delete student"
        )
