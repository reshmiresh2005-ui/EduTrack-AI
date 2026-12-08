
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.assignment_schema import (
    AssignmentCreate,
    AssignmentUpdate
)
from app.security import require_role

router = APIRouter(
    prefix="/assignments",
    tags=["Assignments"]
)


# 1. Create assignment (Admin and Faculty)
@router.post("/")
def create_assignment(
    assignment: AssignmentCreate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO assignments
                    (subject_id, title, description, due_date, created_by)
                    VALUES
                    (:subject_id, :title, :description, :due_date, :created_by)
                """),
                assignment.model_dump()
            )

            assignment_id = result.lastrowid

        return {
            "message": "Assignment created successfully",
            "assignment_id": assignment_id
        }

    except Exception:
        raise HTTPException(400, "Could not create assignment")


# 2. Get all assignments (All logged-in roles)
@router.get("/")
def get_assignments(
    current_user: dict = Depends(require_role("admin", "faculty", "student"))
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT * FROM assignments ORDER BY assignment_id")
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "total_assignments": len(records),
            "assignments": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve assignments")


# 3. Get assignment by ID (All logged-in roles)
@router.get("/{assignment_id}")
def get_assignment(
    assignment_id: int,
    current_user: dict = Depends(require_role("admin", "faculty", "student"))
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM assignments
                    WHERE assignment_id = :assignment_id
                """),
                {"assignment_id": assignment_id}
            )

            record = result.fetchone()

        if not record:
            raise HTTPException(404, "Assignment not found")

        return dict(record._mapping)

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not retrieve assignment")


# 4. Update assignment (Admin and Faculty)
@router.put("/{assignment_id}")
def update_assignment(
    assignment_id: int,
    assignment: AssignmentUpdate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    UPDATE assignments
                    SET subject_id = :subject_id,
                        title = :title,
                        description = :description,
                        due_date = :due_date,
                        created_by = :created_by
                    WHERE assignment_id = :assignment_id
                """),
                {
                    **assignment.model_dump(),
                    "assignment_id": assignment_id
                }
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Assignment not found")

        return {
            "message": "Assignment updated successfully",
            "assignment_id": assignment_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Could not update assignment")


# 5. Delete assignment (Admin only)
@router.delete("/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    DELETE FROM assignments
                    WHERE assignment_id = :assignment_id
                """),
                {"assignment_id": assignment_id}
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Assignment not found")

        return {
            "message": "Assignment deleted successfully",
            "assignment_id": assignment_id
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not delete assignment")
