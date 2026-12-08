
import logging
import uuid

from pathlib import Path
from datetime import datetime, date

from fastapi import (
    APIRouter,
    HTTPException,
    Depends,
    UploadFile,
    File
)
from fastapi.responses import FileResponse
from sqlalchemy import text

from app.database import engine
from app.schemas.submission_schema import (
    SubmissionCreate,
    SubmissionUpdate
)
from app.security import require_role, get_current_user


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/submissions",
    tags=["Assignment Submissions"]
)


# --------------------------------------------------
# FILE STORAGE CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "uploads" / "assignments"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}


# --------------------------------------------------
# 1. CREATE SUBMISSION (ADMIN AND FACULTY)
# --------------------------------------------------

@router.post("/")
def create_submission(
    submission: SubmissionCreate,
    current_user: dict = Depends(
        require_role("admin", "faculty")
    )
):
    try:
        with engine.begin() as connection:

            # Check whether this student already submitted
            existing = connection.execute(
                text("""
                    SELECT submission_id
                    FROM assignment_submissions
                    WHERE assignment_id = :assignment_id
                      AND student_id = :student_id
                """),
                {
                    "assignment_id": submission.assignment_id,
                    "student_id": submission.student_id
                }
            ).mappings().first()

            if existing:

                # Update existing submission
                submission_id = existing["submission_id"]

                connection.execute(
                    text("""
                        UPDATE assignment_submissions
                        SET submitted_at = :submitted_at,
                            status = :status,
                            marks_obtained = :marks_obtained
                        WHERE submission_id = :submission_id
                    """),
                    {
                        "submitted_at": submission.submitted_at,
                        "status": submission.status,
                        "marks_obtained": submission.marks_obtained,
                        "submission_id": submission_id
                    }
                )

                message = "Existing submission updated successfully."

            else:

                # Create new submission
                result = connection.execute(
                    text("""
                        INSERT INTO assignment_submissions
                        (
                            assignment_id,
                            student_id,
                            submitted_at,
                            status,
                            marks_obtained
                        )
                        VALUES
                        (
                            :assignment_id,
                            :student_id,
                            :submitted_at,
                            :status,
                            :marks_obtained
                        )
                    """),
                    submission.model_dump()
                )

                submission_id = result.lastrowid
                message = "Submission recorded successfully."

        return {
            "message": message,
            "submission_id": submission_id
        }

    except Exception:
        logger.exception("Could not create submission")
        raise HTTPException(
            status_code=400,
            detail="Could not record submission."
        )


# --------------------------------------------------
# 2. UPLOAD ASSIGNMENT FILE (STUDENT ONLY)
# --------------------------------------------------

@router.post("/upload/{assignment_id}")
async def upload_assignment_file(
    assignment_id: int,
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role("student"))
):

    file_path = None

    try:
        student_id = current_user.get("student_id")

        if not student_id:
            raise HTTPException(
                status_code=400,
                detail="Student account is not linked to a student record."
            )

        # Validate filename and extension
        original_name = Path(file.filename or "").name
        extension = Path(original_name).suffix.lower()

        if not original_name or extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Only PDF, DOC and DOCX files are allowed."
            )

        # Check assignment exists
        with engine.connect() as connection:
            assignment = connection.execute(
                text("""
                    SELECT assignment_id, due_date
                    FROM assignments
                    WHERE assignment_id = :assignment_id
                """),
                {"assignment_id": assignment_id}
            ).mappings().first()

        if not assignment:
            raise HTTPException(
                status_code=404,
                detail="Assignment not found."
            )

        # Read and validate file size
        file_content = await file.read(MAX_FILE_SIZE + 1)

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File size must not exceed 10 MB."
            )

        # Validate file signature
        if extension == ".pdf":
            if not file_content.startswith(b"%PDF-"):
                raise HTTPException(
                    status_code=400,
                    detail="The uploaded file is not a valid PDF."
                )

        elif extension == ".docx":
            if not file_content.startswith(b"PK"):
                raise HTTPException(
                    status_code=400,
                    detail="The uploaded file is not a valid DOCX document."
                )

        elif extension == ".doc":
            if not file_content.startswith(
                bytes.fromhex("D0CF11E0A1B11AE1")
            ):
                raise HTTPException(
                    status_code=400,
                    detail="The uploaded file is not a valid DOC document."
                )

        # Generate unique filename
        stored_filename = f"{uuid.uuid4().hex}{extension}"
        file_path = UPLOAD_DIR / stored_filename

        # Determine submission status
        current_time = datetime.now()
        due_date = assignment["due_date"]

        if isinstance(due_date, datetime):
            due_date = due_date.date()

        elif isinstance(due_date, str):
            due_date = date.fromisoformat(due_date[:10])

        status = "Submitted"

        if due_date and current_time.date() > due_date:
            status = "Late"

        # Save uploaded file
        file_path.write_bytes(file_content)

        old_file_path = None

        try:
            with engine.begin() as connection:

                # Find existing submission
                existing = connection.execute(
                    text("""
                        SELECT submission_id, file_path
                        FROM assignment_submissions
                        WHERE assignment_id = :assignment_id
                          AND student_id = :student_id
                        FOR UPDATE
                    """),
                    {
                        "assignment_id": assignment_id,
                        "student_id": student_id
                    }
                ).mappings().first()

                if existing:

                    # Update existing submission
                    submission_id = existing["submission_id"]
                    old_file_path = existing["file_path"]

                    connection.execute(
                        text("""
                            UPDATE assignment_submissions
                            SET submitted_at = :submitted_at,
                                status = :status,
                                file_name = :file_name,
                                file_path = :file_path
                            WHERE submission_id = :submission_id
                        """),
                        {
                            "submitted_at": current_time,
                            "status": status,
                            "file_name": original_name,
                            "file_path": stored_filename,
                            "submission_id": submission_id
                        }
                    )

                else:

                    # Create new submission
                    result = connection.execute(
                        text("""
                            INSERT INTO assignment_submissions
                            (
                                assignment_id,
                                student_id,
                                submitted_at,
                                status,
                                marks_obtained,
                                file_name,
                                file_path
                            )
                            VALUES
                            (
                                :assignment_id,
                                :student_id,
                                :submitted_at,
                                :status,
                                NULL,
                                :file_name,
                                :file_path
                            )
                        """),
                        {
                            "assignment_id": assignment_id,
                            "student_id": student_id,
                            "submitted_at": current_time,
                            "status": status,
                            "file_name": original_name,
                            "file_path": stored_filename
                        }
                    )

                    submission_id = result.lastrowid

        except Exception:
            # Remove newly saved file if database operation fails
            if file_path and file_path.exists():
                file_path.unlink()

            raise

        # Delete previous file only after successful DB update
        if old_file_path:
            previous_file = UPLOAD_DIR / Path(old_file_path).name

            if previous_file != file_path and previous_file.is_file():
                previous_file.unlink()

        return {
            "message": "Assignment file uploaded successfully.",
            "submission_id": submission_id,
            "file_name": original_name,
            "status": status
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Assignment file upload failed")
        raise HTTPException(
            status_code=500,
            detail="Could not upload assignment file. Check backend terminal."
        )

    finally:
        await file.close()


# --------------------------------------------------
# 3. GET ALL SUBMISSIONS (ADMIN AND FACULTY)
# --------------------------------------------------

@router.get("/")
def get_submissions(
    current_user: dict = Depends(
        require_role("admin", "faculty")
    )
):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM assignment_submissions
                    ORDER BY submission_id
                """)
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "total_submissions": len(records),
            "submissions": records
        }

    except Exception:
        logger.exception("Could not retrieve submissions")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve submissions."
        )


# --------------------------------------------------
# 4. GET SUBMISSIONS BY STUDENT
# --------------------------------------------------

@router.get("/student/{student_id}")
def get_student_submissions(
    student_id: int,
    current_user: dict = Depends(get_current_user)
):

    role = current_user["role"]

    if role not in ("admin", "faculty", "student"):
        raise HTTPException(403, "Access denied")

    if (
        role == "student"
        and current_user["student_id"] != student_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can view only your own submissions."
        )

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT * FROM assignment_submissions
                    WHERE student_id = :student_id
                    ORDER BY submission_id
                """),
                {"student_id": student_id}
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "student_id": student_id,
            "total_submissions": len(records),
            "submissions": records
        }

    except Exception:
        logger.exception("Could not retrieve student submissions")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve student submissions."
        )


# --------------------------------------------------
# 5. DOWNLOAD SUBMITTED ASSIGNMENT FILE
# --------------------------------------------------

@router.get("/{submission_id}/file")
def download_submission_file(
    submission_id: int,
    current_user: dict = Depends(get_current_user)
):

    role = current_user["role"]

    try:
        with engine.connect() as connection:
            submission = connection.execute(
                text("""
                    SELECT
                        submission_id,
                        student_id,
                        file_name,
                        file_path
                    FROM assignment_submissions
                    WHERE submission_id = :submission_id
                """),
                {"submission_id": submission_id}
            ).mappings().first()

        if not submission:
            raise HTTPException(404, "Submission not found.")

        if (
            role == "student"
            and current_user["student_id"] != submission["student_id"]
        ):
            raise HTTPException(
                403,
                "You can download only your own submitted files."
            )

        if role not in ("admin", "faculty", "student"):
            raise HTTPException(403, "Access denied.")

        if not submission["file_path"]:
            raise HTTPException(
                404,
                "No uploaded file exists for this submission."
            )

        stored_filename = Path(submission["file_path"]).name
        file_path = UPLOAD_DIR / stored_filename

        if not file_path.is_file():
            raise HTTPException(
                404,
                "The uploaded file could not be found."
            )

        return FileResponse(
            path=file_path,
            filename=submission["file_name"],
            media_type="application/octet-stream"
        )

    except HTTPException:
        raise

    except Exception:
        logger.exception("Could not download submission file")
        raise HTTPException(
            500,
            "Could not download submission file."
        )


# --------------------------------------------------
# 6. UPDATE SUBMISSION (ADMIN AND FACULTY)
# --------------------------------------------------

@router.put("/{submission_id}")
def update_submission(
    submission_id: int,
    submission: SubmissionUpdate,
    current_user: dict = Depends(
        require_role("admin", "faculty")
    )
):

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    UPDATE assignment_submissions
                    SET submitted_at = :submitted_at,
                        status = :status,
                        marks_obtained = :marks_obtained
                    WHERE submission_id = :submission_id
                """),
                {
                    **submission.model_dump(),
                    "submission_id": submission_id
                }
            )

            if result.rowcount == 0:
                raise HTTPException(
                    404,
                    "Submission not found."
                )

        return {
            "message": "Submission updated successfully.",
            "submission_id": submission_id
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Could not update submission")
        raise HTTPException(
            500,
            "Could not update submission."
        )


# --------------------------------------------------
# 7. DELETE SUBMISSION (ADMIN ONLY)
# --------------------------------------------------

@router.delete("/{submission_id}")
def delete_submission(
    submission_id: int,
    current_user: dict = Depends(require_role("admin"))
):

    try:
        with engine.begin() as connection:

            # Get uploaded file path before deleting the record
            existing = connection.execute(
                text("""
                    SELECT file_path
                    FROM assignment_submissions
                    WHERE submission_id = :submission_id
                """),
                {"submission_id": submission_id}
            ).mappings().first()

            if not existing:
                raise HTTPException(
                    404,
                    "Submission not found."
                )

            connection.execute(
                text("""
                    DELETE FROM assignment_submissions
                    WHERE submission_id = :submission_id
                """),
                {"submission_id": submission_id}
            )

        # Delete stored file after successful database deletion
        if existing["file_path"]:
            stored_filename = Path(existing["file_path"]).name
            file_path = UPLOAD_DIR / stored_filename

            if file_path.is_file():
                file_path.unlink()

        return {
            "message": "Submission deleted successfully.",
            "submission_id": submission_id
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Could not delete submission")
        raise HTTPException(
            500,
            detail="Could not delete submission."
        )
