
from pydantic import BaseModel, EmailStr, Field


class StudentCreate(BaseModel):
    register_number: str = Field(min_length=1, max_length=30)
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    department: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=8)

class StudentUpdate(BaseModel):
    register_number: str = Field(min_length=1, max_length=30)
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    department: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=8)