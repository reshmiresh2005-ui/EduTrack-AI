
from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class SubmissionCreate(BaseModel):
    assignment_id: int
    student_id: int
    submitted_at: datetime | None = None
    status: Literal["Submitted", "Late", "Missing"] = "Missing"
    marks_obtained: float | None = Field(default=None, ge=0)


class SubmissionUpdate(BaseModel):
    submitted_at: datetime | None = None
    status: Literal["Submitted", "Late", "Missing"]
    marks_obtained: float | None = Field(default=None, ge=0)
