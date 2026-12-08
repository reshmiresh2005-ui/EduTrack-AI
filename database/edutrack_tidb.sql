
USE edutrack_ai;

-- 1. STUDENTS
CREATE TABLE students (
    student_id INT NOT NULL AUTO_INCREMENT,
    register_number VARCHAR(30) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) DEFAULT NULL,
    department VARCHAR(50) DEFAULT NULL,
    semester INT DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id),
    UNIQUE KEY register_number (register_number),
    UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. SUBJECTS
CREATE TABLE subjects (
    subject_id INT NOT NULL AUTO_INCREMENT,
    subject_code VARCHAR(30) NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    department VARCHAR(50) NOT NULL,
    semester INT NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (subject_id),
    UNIQUE KEY subject_code (subject_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. USERS
CREATE TABLE users (
    user_id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student','faculty','admin') NOT NULL,
    student_id INT DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY email (email),
    UNIQUE KEY student_id (student_id),
    CONSTRAINT users_ibfk_1
        FOREIGN KEY (student_id) REFERENCES students (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. ASSIGNMENTS
CREATE TABLE assignments (
    assignment_id INT NOT NULL AUTO_INCREMENT,
    subject_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    due_date DATE DEFAULT NULL,
    created_by INT DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (assignment_id),
    KEY subject_id (subject_id),
    KEY created_by (created_by),
    CONSTRAINT assignments_ibfk_1
        FOREIGN KEY (subject_id) REFERENCES subjects (subject_id),
    CONSTRAINT assignments_ibfk_2
        FOREIGN KEY (created_by) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. ATTENDANCE
CREATE TABLE attendance (
    attendance_id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    subject_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    session_no INT DEFAULT 1,
    status ENUM('Present','Absent','Late') NOT NULL,
    recorded_by INT DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (attendance_id),
    UNIQUE KEY student_id (student_id, subject_id, attendance_date, session_no),
    KEY subject_id (subject_id),
    KEY recorded_by (recorded_by),
    CONSTRAINT attendance_ibfk_1
        FOREIGN KEY (student_id) REFERENCES students (student_id),
    CONSTRAINT attendance_ibfk_2
        FOREIGN KEY (subject_id) REFERENCES subjects (subject_id),
    CONSTRAINT attendance_ibfk_3
        FOREIGN KEY (recorded_by) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. MARKS
CREATE TABLE marks (
    mark_id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    subject_id INT NOT NULL,
    assessment_name VARCHAR(100) NOT NULL,
    max_marks DECIMAL(6,2) NOT NULL,
    marks_obtained DECIMAL(6,2) NOT NULL,
    assessment_date DATE DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (mark_id),
    KEY student_id (student_id),
    KEY subject_id (subject_id),
    CONSTRAINT marks_ibfk_1
        FOREIGN KEY (student_id) REFERENCES students (student_id),
    CONSTRAINT marks_ibfk_2
        FOREIGN KEY (subject_id) REFERENCES subjects (subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. PREDICTIONS
CREATE TABLE predictions (
    prediction_id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    attendance_percentage DECIMAL(5,2) DEFAULT NULL,
    average_marks DECIMAL(6,2) DEFAULT NULL,
    risk_score DECIMAL(5,2) DEFAULT NULL,
    risk_level ENUM('Low','Medium','High') NOT NULL,
    model_version VARCHAR(50) DEFAULT NULL,
    predicted_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (prediction_id),
    KEY student_id (student_id),
    CONSTRAINT predictions_ibfk_1
        FOREIGN KEY (student_id) REFERENCES students (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 8. ASSIGNMENT SUBMISSIONS
CREATE TABLE assignment_submissions (
    submission_id INT NOT NULL AUTO_INCREMENT,
    assignment_id INT NOT NULL,
    student_id INT NOT NULL,
    submitted_at DATETIME DEFAULT NULL,
    status ENUM('Submitted','Late','Missing') DEFAULT 'Missing',
    marks_obtained DECIMAL(6,2) DEFAULT NULL,
    file_name VARCHAR(255) DEFAULT NULL,
    file_path VARCHAR(500) DEFAULT NULL,
    PRIMARY KEY (submission_id),
    UNIQUE KEY assignment_id (assignment_id, student_id),
    KEY student_id (student_id),
    CONSTRAINT assignment_submissions_ibfk_1
        FOREIGN KEY (assignment_id) REFERENCES assignments (assignment_id),
    CONSTRAINT assignment_submissions_ibfk_2
        FOREIGN KEY (student_id) REFERENCES students (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
