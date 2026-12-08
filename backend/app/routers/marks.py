
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.marks_schema import MarkCreate, MarkUpdate
from app.security import require_role, get_current_user

router = APIRouter(
    prefix="/marks",
    tags=["Marks"]
)


# 1. Create marks (Admin and Faculty)
@router.post("/")
def create_mark(
    mark: MarkCreate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    if mark.marks_obtained > mark.max_marks:
        raise HTTPException(
            status_code=400,
            detail="Marks obtained cannot exceed maximum marks"
        )

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO marks
                    (student_id, subject_id, assessment_name,
                     max_marks, marks_obtained, assessment_date)
                    VALUES
                    (:student_id, :subject_id, :assessment_name,
                     :max_marks, :marks_obtained, :assessment_date)
                """),
                mark.model_dump()
            )

            mark_id = result.lastrowid

        return {
            "message": "Marks added successfully",
            "mark_id": mark_id
        }

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not add marks"
        )


# 2. Get all marks (Admin and Faculty)
@router.get("/")
def get_marks(
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT * FROM marks ORDER BY mark_id")
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "total_records": len(records),
            "marks": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve marks")


# 3. Get marks for one student
@router.get("/student/{student_id}")
def get_student_marks(
    student_id: int,
    current_user: dict = Depends(get_current_user)
):
    role = current_user["role"]

    if role not in ("admin", "faculty", "student"):
        raise HTTPException(403, "Access denied")

    if role == "student" and current_user["student_id"] != student_id:
        raise HTTPException(
            403,
            "You can only view your own marks"
        )

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM marks
                    WHERE student_id = :student_id
                    ORDER BY assessment_date
                """),
                {"student_id": student_id}
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "student_id": student_id,
            "total_records": len(records),
            "marks": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve student marks")


# 4. Update marks (Admin and Faculty)
@router.put("/{mark_id}")
def update_mark(
    mark_id: int,
    mark: MarkUpdate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    if mark.marks_obtained > mark.max_marks:
        raise HTTPException(
            status_code=400,
            detail="Marks obtained cannot exceed maximum marks"
        )

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    UPDATE marks
                    SET student_id = :student_id,
                        subject_id = :subject_id,
                        assessment_name = :assessment_name,
                        max_marks = :max_marks,
                        marks_obtained = :marks_obtained,
                        assessment_date = :assessment_date
                    WHERE mark_id = :mark_id
                """),
                {
                    **mark.model_dump(),
                    "mark_id": mark_id
                }
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Mark record not found")

        return {
            "message": "Marks updated successfully",
            "mark_id": mark_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Could not update marks")


# 5. Delete marks (Admin only)
@router.delete("/{mark_id}")
def delete_mark(
    mark_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("DELETE FROM marks WHERE mark_id = :mark_id"),
                {"mark_id": mark_id}
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Mark record not found")

        return {
            "message": "Mark record deleted successfully",
            "mark_id": mark_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not delete mark record")
