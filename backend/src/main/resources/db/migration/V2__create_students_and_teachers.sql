-- V2: Create students and teachers tables
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),
    college_id UUID NOT NULL REFERENCES colleges(id),
    register_number VARCHAR(50) NOT NULL,
    department VARCHAR(100),
    year_of_study INT,
    section VARCHAR(10),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    CONSTRAINT uq_college_register UNIQUE (college_id, register_number)
);

CREATE INDEX idx_students_user ON students(user_id);
CREATE INDEX idx_students_college ON students(college_id);
CREATE INDEX idx_students_register ON students(register_number);

CREATE TABLE teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),
    qualification VARCHAR(255),
    experience_years INT,
    specialization VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255),
    updated_by VARCHAR(255)
);

CREATE INDEX idx_teachers_user ON teachers(user_id);
