
from datetime import date
from decimal import Decimal
from pydantic import BaseModel, Field


class MarkCreate(BaseModel):
    student_id: int
    subject_id: int
    assessment_name: str = Field(min_length=1, max_length=100)
    max_marks: Decimal = Field(gt=0)
    marks_obtained: Decimal = Field(ge=0)
    assessment_date: date | None = None


class MarkUpdate(BaseModel):
    student_id: int
    subject_id: int
    assessment_name: str = Field(min_length=1, max_length=100)
    max_marks: Decimal = Field(gt=0)
    marks_obtained: Decimal = Field(ge=0)
    assessment_date: date | None = None
