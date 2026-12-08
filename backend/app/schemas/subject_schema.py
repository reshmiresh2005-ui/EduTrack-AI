
from pydantic import BaseModel, Field


class SubjectCreate(BaseModel):
    subject_code: str = Field(min_length=1, max_length=30)
    subject_name: str = Field(min_length=1, max_length=100)
    department: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=8)


class SubjectUpdate(BaseModel):
    subject_code: str = Field(min_length=1, max_length=30)
    subject_name: str = Field(min_length=1, max_length=100)
    department: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=8)
