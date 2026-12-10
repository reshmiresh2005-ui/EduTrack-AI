# EduTrack-AI 🎓

### Student Academic Performance Analysis and Early Risk Prediction System

EduTrack-AI is a full-stack web application designed to manage student academic information, monitor academic performance, and identify students who may be at academic risk using machine learning.

## 🌐 Live Demo

**Website:** https://edutrack-ai-frontend.vercel.app

**Backend API:** https://edutrack-ai-backend-b3uv.onrender.com

**API Documentation:** https://edutrack-ai-backend-b3uv.onrender.com/docs

## ✨ Features

- **User Authentication:** Login and role-based access for Admin, Faculty, and Students.
- **Student Management:** Add, view, and manage student information.
- **Faculty Management:** Create and manage faculty accounts.
- **Subject Management:** Manage academic subjects.
- **Attendance Management:** Record and monitor student attendance.
- **Marks Management:** Store and track student marks.
- **Assignment Management:** Create assignments and manage submissions.
- **AI-Based Risk Prediction:** Predict students who may be at academic risk using machine learning.
- **Academic Dashboard:** View and monitor student academic information.

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- Recharts

### Backend
- Python
- FastAPI
- Pandas
- NumPy
- SQLAlchemy
- PyMySQL
- Scikit-learn
- Joblib

### Database
- TiDB Cloud (MySQL Compatible)

### Deployment
- Frontend: Vercel
- Backend: Render
- Database: TiDB Cloud

## 🏗️ Project Structure

```text
EduTrack-AI/
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── models/
│   │   ├── database.py
│   │   └── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── ml/
│   └── train_model.py
│
├── database/
│
└── README.md
```

## 🚀 Running the Project Locally

### 1. Clone the Repository

```bash
git clone https://github.com/reshmiresh2005-ui/EduTrack-AI.git
cd EduTrack-AI
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in the backend folder and configure the required database connection and application settings.

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend `.env` file:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🤖 Machine Learning

EduTrack-AI uses a machine learning approach to analyze student academic performance and predict potential academic risks.

The project uses a Random Forest classification model for risk prediction.

## 🎯 Project Objective

The main objective of EduTrack-AI is to help educational institutions monitor student academic performance, manage academic records efficiently, and identify students who may need additional academic support.

## 👩‍💻 Developer

Developed as a full-stack academic project using AI, machine learning, and web development technologies.

## 📄 License

This project is developed for educational and learning purposes.


## 📸 Project Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Admin Dashboard
![Admin Dashboard](screenshots/dashboard.png)

### Student Management
![Student Management](screenshots/students.png)

### Marks and Attendance
![Marks and Attendance](screenshots/attendance.png)

### AI Risk Prediction
![AI Risk Prediction](screenshots/risk-prediction.png)

### Faculty Management
![Faculty Management](screenshots/faculty-management.png)

### Student Report Management
![Student Report](screenshots/student-report.png)