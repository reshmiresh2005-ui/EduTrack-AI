
import os
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine
from app.routers import (
    student,
    subject,
    attendance,
    marks,
    assignment,
    submission,
    prediction,
    auth
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="EduTrack AI",
    description="Student Academic Performance Analysis and Early Risk Prediction System",
    version="1.0.0"
)

# Frontend URLs allowed to access the backend
frontend_urls = os.getenv("FRONTEND_URL", "")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

# Add deployed frontend URL when available
if frontend_urls:
    allowed_origins.extend(
        url.strip().rstrip("/")
        for url in frontend_urls.split(",")
        if url.strip()
    )

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(student.router)
app.include_router(subject.router)
app.include_router(attendance.router)
app.include_router(marks.router)
app.include_router(assignment.router)
app.include_router(submission.router)
app.include_router(prediction.router)
app.include_router(auth.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to EduTrack AI Backend!",
        "status": "Running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "EduTrack AI"
    }


@app.get("/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT DATABASE()")
            )
            database_name = result.scalar()

        return {
            "status": "connected",
            "database": database_name
        }

    except Exception:
        logger.exception("DATABASE CONNECTION ERROR")

        return {
            "status": "error",
            "message": "Database connection failed. Check Render logs."
        }
