
from datetime import date
from pydantic import BaseModel, Field


class AssignmentCreate(BaseModel):
    subject_id: int
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    due_date: date | None = None
    created_by: int | None = None


class AssignmentUpdate(BaseModel):
    subject_id: int
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    due_date: date | None = None
    created_by: int | None = None
