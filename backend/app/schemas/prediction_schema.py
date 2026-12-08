
from pydantic import BaseModel, Field
from typing import Literal


class PredictionCreate(BaseModel):
    student_id: int
    attendance_percentage: float = Field(ge=0, le=100)
    average_marks: float = Field(ge=0, le=100)


class PredictionResponse(BaseModel):
    student_id: int
    attendance_percentage: float
    average_marks: float
    risk_score: float
    risk_level: Literal["Low", "Medium", "High"]
    model_version: str
