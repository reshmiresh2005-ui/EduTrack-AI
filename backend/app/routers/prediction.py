
from pathlib import Path

import joblib
import pandas as pd

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text

from app.database import engine
from app.schemas.prediction_schema import PredictionCreate
from app.security import require_role, get_current_user


router = APIRouter(
    prefix="/predictions",
    tags=["Predictions"]
)


# Load the trained machine-learning model
PROJECT_ROOT = Path(__file__).resolve().parents[3]
MODEL_PATH = PROJECT_ROOT / "ml" / "student_risk_model.joblib"

try:
    model = joblib.load(MODEL_PATH)
except FileNotFoundError:
    model = None


MODEL_VERSION = "random-forest-demo-v1"


# Common function to generate an ML prediction
def predict_risk(attendance_percentage, average_marks):

    if model is None:
        raise HTTPException(
            status_code=500,
            detail="ML model file not found. Train the model first."
        )

    input_data = pd.DataFrame(
        [{
            "attendance_percentage": attendance_percentage,
            "average_marks": average_marks
        }]
    )

    risk_level = str(model.predict(input_data)[0])

    probabilities = model.predict_proba(input_data)[0]

    probability_map = dict(
        zip(model.classes_, probabilities)
    )

    risk_score = (
        probability_map.get("High", 0) * 100
        + probability_map.get("Medium", 0) * 50
    )

    return risk_level, round(float(risk_score), 2)


# 1. Manual ML prediction (Admin and Faculty)
@router.post("/")
def create_prediction(
    data: PredictionCreate,
    current_user: dict = Depends(require_role("admin", "faculty"))
):

    try:
        risk_level, risk_score = predict_risk(
            data.attendance_percentage,
            data.average_marks
        )

        with engine.begin() as connection:

            student = connection.execute(
                text("""
                    SELECT student_id
                    FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": data.student_id}
            ).first()

            if not student:
                raise HTTPException(404, "Student not found")

            result = connection.execute(
                text("""
                    INSERT INTO predictions (
                        student_id,
                        attendance_percentage,
                        average_marks,
                        risk_score,
                        risk_level,
                        model_version
                    )
                    VALUES (
                        :student_id,
                        :attendance_percentage,
                        :average_marks,
                        :risk_score,
                        :risk_level,
                        :model_version
                    )
                """),
                {
                    "student_id": data.student_id,
                    "attendance_percentage": data.attendance_percentage,
                    "average_marks": data.average_marks,
                    "risk_score": risk_score,
                    "risk_level": risk_level,
                    "model_version": MODEL_VERSION
                }
            )

        return {
            "message": "ML prediction generated successfully",
            "prediction_id": result.lastrowid,
            "student_id": data.student_id,
            "attendance_percentage": data.attendance_percentage,
            "average_marks": data.average_marks,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "model_version": MODEL_VERSION
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not generate prediction")


# 2. Automatic prediction (Admin and Faculty)
@router.post("/auto/{student_id}")
def create_automatic_prediction(
    student_id: int,
    current_user: dict = Depends(require_role("admin", "faculty"))
):

    try:
        with engine.begin() as connection:

            student = connection.execute(
                text("""
                    SELECT student_id
                    FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            ).first()

            if not student:
                raise HTTPException(404, "Student not found")

            attendance_records = connection.execute(
                text("""
                    SELECT status
                    FROM attendance
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            ).fetchall()

            if not attendance_records:
                raise HTTPException(
                    400,
                    "No attendance records found for this student."
                )

            total_sessions = len(attendance_records)

            attended_sessions = sum(
                1 for record in attendance_records
                if record.status in ["Present", "Late"]
            )

            attendance_percentage = round(
                (attended_sessions / total_sessions) * 100,
                2
            )

            marks_result = connection.execute(
                text("""
                    SELECT
                        COALESCE(SUM(marks_obtained), 0) AS total_obtained,
                        COALESCE(SUM(max_marks), 0) AS total_max
                    FROM marks
                    WHERE student_id = :student_id
                """),
                {"student_id": student_id}
            ).first()

            total_obtained = float(marks_result.total_obtained)
            total_max = float(marks_result.total_max)

            if total_max <= 0:
                raise HTTPException(
                    400,
                    "No marks records found for this student."
                )

            average_marks = round(
                (total_obtained / total_max) * 100,
                2
            )

            risk_level, risk_score = predict_risk(
                attendance_percentage,
                average_marks
            )

            result = connection.execute(
                text("""
                    INSERT INTO predictions (
                        student_id,
                        attendance_percentage,
                        average_marks,
                        risk_score,
                        risk_level,
                        model_version
                    )
                    VALUES (
                        :student_id,
                        :attendance_percentage,
                        :average_marks,
                        :risk_score,
                        :risk_level,
                        :model_version
                    )
                """),
                {
                    "student_id": student_id,
                    "attendance_percentage": attendance_percentage,
                    "average_marks": average_marks,
                    "risk_score": risk_score,
                    "risk_level": risk_level,
                    "model_version": MODEL_VERSION
                }
            )

        return {
            "message": "Automatic ML prediction generated successfully",
            "prediction_id": result.lastrowid,
            "student_id": student_id,
            "total_sessions": total_sessions,
            "attended_sessions": attended_sessions,
            "attendance_percentage": attendance_percentage,
            "total_marks_obtained": total_obtained,
            "total_max_marks": total_max,
            "average_marks": average_marks,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "model_version": MODEL_VERSION
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(500, "Could not generate automatic prediction")


# 3. View all predictions (Admin and Faculty)
@router.get("/")
def get_predictions(
    current_user: dict = Depends(require_role("admin", "faculty"))
):

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT *
                    FROM predictions
                    ORDER BY prediction_id DESC
                """)
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "total_predictions": len(records),
            "predictions": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve predictions")


# 4. View predictions for one student
@router.get("/student/{student_id}")
def get_student_predictions(
    student_id: int,
    current_user: dict = Depends(get_current_user)
):

    role = current_user["role"]

    if role not in ("admin", "faculty", "student"):
        raise HTTPException(403, "Access denied")

    if role == "student" and current_user["student_id"] != student_id:
        raise HTTPException(
            403,
            "You can only view your own predictions"
        )

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT *
                    FROM predictions
                    WHERE student_id = :student_id
                    ORDER BY prediction_id DESC
                """),
                {"student_id": student_id}
            )

            records = [
                dict(row._mapping) for row in result
            ]

        return {
            "student_id": student_id,
            "total_predictions": len(records),
            "predictions": records
        }

    except Exception:
        raise HTTPException(500, "Could not retrieve student predictions")
