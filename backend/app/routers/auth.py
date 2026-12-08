
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text

from app.database import engine
from app.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user
)

# Load environment variables
env_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(env_path)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# -------------------------------
# REQUEST MODELS
# -------------------------------

class RegisterRequest(BaseModel):
    student_id: int
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AdminSetupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class FacultyCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


# -------------------------------
# 1. STUDENT REGISTRATION
# -------------------------------

@router.post("/register")
def register_user(data: RegisterRequest):
    try:
        with engine.begin() as connection:
            student = connection.execute(
                text("""
                    SELECT student_id, full_name, email
                    FROM students
                    WHERE student_id = :student_id
                """),
                {"student_id": data.student_id}
            ).first()

            if not student:
                raise HTTPException(
                    status_code=404,
                    detail="Student not found."
                )

            if (
                not student.email
                or student.email.lower() != data.email.lower()
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Email does not match the student's registered email."
                )

            existing = connection.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE email = :email
                       OR student_id = :student_id
                """),
                {
                    "email": data.email,
                    "student_id": data.student_id
                }
            ).first()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="An account already exists for this email or student."
                )

            hashed_password = get_password_hash(data.password)

            result = connection.execute(
                text("""
                    INSERT INTO users (
                        full_name,
                        email,
                        password_hash,
                        role,
                        student_id
                    )
                    VALUES (
                        :full_name,
                        :email,
                        :password_hash,
                        'student',
                        :student_id
                    )
                """),
                {
                    "full_name": student.full_name,
                    "email": data.email,
                    "password_hash": hashed_password,
                    "student_id": data.student_id
                }
            )

        return {
            "message": "Student account created successfully.",
            "user_id": result.lastrowid,
            "full_name": student.full_name,
            "email": data.email,
            "role": "student"
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to register user."
        )


# -------------------------------
# 2. USER LOGIN
# -------------------------------

@router.post("/login")
def login_user(data: LoginRequest):
    with engine.connect() as connection:
        user = connection.execute(
            text("""
                SELECT
                    user_id,
                    full_name,
                    email,
                    password_hash,
                    role,
                    student_id
                FROM users
                WHERE email = :email
            """),
            {"email": data.email}
        ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    access_token = create_access_token({
        "sub": str(user.user_id),
        "role": user.role
    })

    return {
        "message": "Login successful.",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "student_id": user.student_id
        }
    }


# -------------------------------
# 3. FIRST ADMIN ACCOUNT SETUP
# -------------------------------

@router.post("/setup-admin")
def setup_admin(
    data: AdminSetupRequest,
    x_admin_setup_key: str = Header(...)
):
    setup_key = os.getenv("ADMIN_SETUP_KEY")

    if not setup_key or x_admin_setup_key != setup_key:
        raise HTTPException(
            status_code=403,
            detail="Invalid admin setup key."
        )

    try:
        with engine.begin() as connection:
            admin_exists = connection.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE role = 'admin'
                    LIMIT 1
                """)
            ).first()

            if admin_exists:
                raise HTTPException(
                    status_code=409,
                    detail="An admin account already exists."
                )

            existing = connection.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE email = :email
                """),
                {"email": data.email}
            ).first()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="This email is already registered."
                )

            hashed_password = get_password_hash(data.password)

            result = connection.execute(
                text("""
                    INSERT INTO users (
                        full_name,
                        email,
                        password_hash,
                        role,
                        student_id
                    )
                    VALUES (
                        :full_name,
                        :email,
                        :password_hash,
                        'admin',
                        NULL
                    )
                """),
                {
                    "full_name": data.full_name,
                    "email": data.email,
                    "password_hash": hashed_password
                }
            )

        return {
            "message": "First admin account created successfully.",
            "user_id": result.lastrowid,
            "full_name": data.full_name,
            "email": data.email,
            "role": "admin"
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to create admin account."
        )


# -------------------------------
# 4. CREATE FACULTY ACCOUNT
# ADMIN ONLY
# -------------------------------

@router.post("/create-faculty")
def create_faculty(
    data: FacultyCreateRequest,
    current_user: dict = Depends(get_current_user)
):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Admin can create faculty accounts."
        )

    try:
        with engine.begin() as connection:
            existing = connection.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE email = :email
                """),
                {"email": data.email}
            ).first()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="This email is already registered."
                )

            hashed_password = get_password_hash(data.password)

            result = connection.execute(
                text("""
                    INSERT INTO users (
                        full_name,
                        email,
                        password_hash,
                        role,
                        student_id
                    )
                    VALUES (
                        :full_name,
                        :email,
                        :password_hash,
                        'faculty',
                        NULL
                    )
                """),
                {
                    "full_name": data.full_name,
                    "email": data.email,
                    "password_hash": hashed_password
                }
            )

        return {
            "message": "Faculty account created successfully.",
            "user_id": result.lastrowid,
            "full_name": data.full_name,
            "email": data.email,
            "role": "faculty"
        }

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to create faculty account."
        )


# -------------------------------
# 5. GET ALL FACULTY MEMBERS
# ADMIN ONLY
# -------------------------------

@router.get("/faculty")
def get_all_faculty(
    current_user: dict = Depends(get_current_user)
):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Admin can view faculty accounts."
        )

    try:
        with engine.connect() as connection:
            faculty = connection.execute(
                text("""
                    SELECT user_id, full_name, email, role
                    FROM users
                    WHERE role = 'faculty'
                    ORDER BY user_id DESC
                """)
            ).mappings().all()

        return {
            "message": "Faculty accounts retrieved successfully.",
            "total_faculty": len(faculty),
            "faculty": [dict(member) for member in faculty]
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve faculty accounts."
        )


# -------------------------------
# 6. GET CURRENT LOGGED-IN USER
# -------------------------------

@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "message": "User authenticated successfully.",
        "user": current_user
    }
