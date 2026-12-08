
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field


class AttendanceCreate(BaseModel):
    student_id: int
    subject_id: int
    attendance_date: date
    session_no: int = Field(default=1, ge=1)
    status: Literal["Present", "Absent", "Late"]


class AttendanceUpdate(BaseModel):
    attendance_date: date
    session_no: int = Field(ge=1)
    status: Literal["Present", "Absent", "Late"]
