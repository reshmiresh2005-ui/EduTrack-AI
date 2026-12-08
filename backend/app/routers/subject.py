
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.subject_schema import SubjectCreate, SubjectUpdate
from app.security import require_role

router = APIRouter(
    prefix="/subjects",
    tags=["Subjects"]
)


# POST: Create a new subject (Admin only)
@router.post("/")
def create_subject(
    subject: SubjectCreate,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO subjects
                    (subject_code, subject_name, department, semester)
                    VALUES
                    (:subject_code, :subject_name, :department, :semester)
                """),
                subject.model_dump()
            )

            subject_id = result.lastrowid

        return {
            "message": "Subject created successfully",
            "subject_id": subject_id,
            "subject_code": subject.subject_code
        }

    except Exception as error:
        if "Duplicate entry" in str(error):
            raise HTTPException(409, "Subject code already exists")

        raise HTTPException(500, "Could not create subject")


# GET: View all subjects (Admin, Faculty and Student)
@router.get("/")
def get_subjects(
    current_user: dict = Depends(
        require_role("admin", "faculty", "student")
    )
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT * FROM subjects ORDER BY subject_id")
            )

            subjects = [
                dict(row._mapping) for row in result.fetchall()
            ]

        return {
            "total_subjects": len(subjects),
            "subjects": subjects
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve subjects")


# GET: View one subject by ID
@router.get("/{subject_id}")
def get_subject_by_id(
    subject_id: int,
    current_user: dict = Depends(
        require_role("admin", "faculty", "student")
    )
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM subjects
                    WHERE subject_id = :subject_id
                """),
                {"subject_id": subject_id}
            )

            subject = result.fetchone()

        if subject is None:
            raise HTTPException(404, "Subject not found")

        return dict(subject._mapping)

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not retrieve subject")


# PUT: Update subject information (Admin and Faculty)
@router.put("/{subject_id}")
def update_subject(
    subject_id: int,
    subject: SubjectUpdate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            existing = connection.execute(
                text("""
                    SELECT subject_id FROM subjects
                    WHERE subject_id = :subject_id
                """),
                {"subject_id": subject_id}
            ).fetchone()

            if existing is None:
                raise HTTPException(404, "Subject not found")

            connection.execute(
                text("""
                    UPDATE subjects
                    SET subject_code = :subject_code,
                        subject_name = :subject_name,
                        department = :department,
                        semester = :semester
                    WHERE subject_id = :subject_id
                """),
                {
                    **subject.model_dump(),
                    "subject_id": subject_id
                }
            )

        return {
            "message": "Subject updated successfully",
            "subject_id": subject_id
        }

    except HTTPException:
        raise
    except Exception as error:
        if "Duplicate entry" in str(error):
            raise HTTPException(409, "Subject code already exists")

        raise HTTPException(500, "Could not update subject")


# DELETE: Delete a subject (Admin only)
@router.delete("/{subject_id}")
def delete_subject(
    subject_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    DELETE FROM subjects
                    WHERE subject_id = :subject_id
                """),
                {"subject_id": subject_id}
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Subject not found")

        return {
            "message": "Subject deleted successfully",
            "subject_id": subject_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not delete subject")
