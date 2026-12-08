-- Extra logins for local testing. Password for every account below is Admin@123.
-- Trainers trainer01@ptms.com to trainer10@ptms.com. Students student01@ptms.com to student20@ptms.com.
-- Trainers 01-05 and students 01-10 are on Batch A. Trainers 06-10 and students 11-20 are on Batch B.

INSERT INTO users (id, email, password_hash, full_name, phone, status, email_verified)
SELECT s.id, s.email, s.password_hash, s.full_name, s.phone, 'ACTIVE', TRUE
FROM (VALUES
    ('a1100001-0000-4000-8000-000000000001'::uuid, 'trainer01@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Meera Iyer', '9820001001'),
    ('a1100001-0000-4000-8000-000000000002'::uuid, 'trainer02@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Kabir Das', '9820001002'),
    ('a1100001-0000-4000-8000-000000000003'::uuid, 'trainer03@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Sneha Rao', '9820001003'),
    ('a1100001-0000-4000-8000-000000000004'::uuid, 'trainer04@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Arjun Menon', '9820001004'),
    ('a1100001-0000-4000-8000-000000000005'::uuid, 'trainer05@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Divya Krishnan', '9820001005'),
    ('a1100001-0000-4000-8000-000000000006'::uuid, 'trainer06@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Vikram Shah', '9820001006'),
    ('a1100001-0000-4000-8000-000000000007'::uuid, 'trainer07@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Nisha Kulkarni', '9820001007'),
    ('a1100001-0000-4000-8000-000000000008'::uuid, 'trainer08@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Rahul Bose', '9820001008'),
    ('a1100001-0000-4000-8000-000000000009'::uuid, 'trainer09@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Pooja Reddy', '9820001009'),
    ('a1100001-0000-4000-8000-000000000010'::uuid, 'trainer10@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Farhan Qureshi', '9820001010')
) AS s(id, email, password_hash, full_name, phone)
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.email = s.email);

INSERT INTO user_roles (id, user_id, role_id, college_id)
SELECT gen_random_uuid(), u.id, r.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
JOIN roles r ON r.role_name = 'TEACHER'
WHERE u.email LIKE 'trainer%@ptms.com'
  AND NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id);

INSERT INTO teachers (id, user_id, qualification, experience_years, specialization, status)
SELECT t.id, u.id, 'MA English', 5, t.specialization, 'ACTIVE'
FROM (VALUES
    ('a2100001-0000-4000-8000-000000000001'::uuid, 'trainer01@ptms.com', 'CSE speaking'),
    ('a2100001-0000-4000-8000-000000000002'::uuid, 'trainer02@ptms.com', 'Listening'),
    ('a2100001-0000-4000-8000-000000000003'::uuid, 'trainer03@ptms.com', 'Pronunciation'),
    ('a2100001-0000-4000-8000-000000000004'::uuid, 'trainer04@ptms.com', 'Group discussion'),
    ('a2100001-0000-4000-8000-000000000005'::uuid, 'trainer05@ptms.com', 'Writing'),
    ('a2100001-0000-4000-8000-000000000006'::uuid, 'trainer06@ptms.com', 'Interview skills'),
    ('a2100001-0000-4000-8000-000000000007'::uuid, 'trainer07@ptms.com', 'Body language'),
    ('a2100001-0000-4000-8000-000000000008'::uuid, 'trainer08@ptms.com', 'Workplace English'),
    ('a2100001-0000-4000-8000-000000000009'::uuid, 'trainer09@ptms.com', 'Presentation'),
    ('a2100001-0000-4000-8000-000000000010'::uuid, 'trainer10@ptms.com', 'Final assessment')
) AS t(id, email, specialization)
JOIN users u ON u.email = t.email
WHERE NOT EXISTS (SELECT 1 FROM teachers th WHERE th.user_id = u.id);

INSERT INTO users (id, email, password_hash, full_name, phone, status, email_verified)
SELECT s.id, s.email, s.password_hash, s.full_name, s.phone, 'ACTIVE', TRUE
FROM (VALUES
    ('b1100001-0000-4000-8000-000000000001'::uuid, 'student01@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Aisha Khan', '9811001001'),
    ('b1100001-0000-4000-8000-000000000002'::uuid, 'student02@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Dev Sharma', '9811001002'),
    ('b1100001-0000-4000-8000-000000000003'::uuid, 'student03@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Ishaan Gupta', '9811001003'),
    ('b1100001-0000-4000-8000-000000000004'::uuid, 'student04@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Kiara Joshi', '9811001004'),
    ('b1100001-0000-4000-8000-000000000005'::uuid, 'student05@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Lakshmi Pillai', '9811001005'),
    ('b1100001-0000-4000-8000-000000000006'::uuid, 'student06@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Manav Singh', '9811001006'),
    ('b1100001-0000-4000-8000-000000000007'::uuid, 'student07@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Neha Bansal', '9811001007'),
    ('b1100001-0000-4000-8000-000000000008'::uuid, 'student08@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Omkar Deshmukh', '9811001008'),
    ('b1100001-0000-4000-8000-000000000009'::uuid, 'student09@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Ritika Jain', '9811001009'),
    ('b1100001-0000-4000-8000-000000000010'::uuid, 'student10@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Siddharth Rao', '9811001010'),
    ('b1100001-0000-4000-8000-000000000011'::uuid, 'student11@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Tara Menon', '9811001011'),
    ('b1100001-0000-4000-8000-000000000012'::uuid, 'student12@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Uday Nair', '9811001012'),
    ('b1100001-0000-4000-8000-000000000013'::uuid, 'student13@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Vanya Shah', '9811001013'),
    ('b1100001-0000-4000-8000-000000000014'::uuid, 'student14@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Yash Reddy', '9811001014'),
    ('b1100001-0000-4000-8000-000000000015'::uuid, 'student15@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Zara Qureshi', '9811001015'),
    ('b1100001-0000-4000-8000-000000000016'::uuid, 'student16@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Aditya Iyer', '9811001016'),
    ('b1100001-0000-4000-8000-000000000017'::uuid, 'student17@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Bhavna Das', '9811001017'),
    ('b1100001-0000-4000-8000-000000000018'::uuid, 'student18@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Chirag Bose', '9811001018'),
    ('b1100001-0000-4000-8000-000000000019'::uuid, 'student19@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Diya Kulkarni', '9811001019'),
    ('b1100001-0000-4000-8000-000000000020'::uuid, 'student20@ptms.com', '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', 'Eshan Pillai', '9811001020')
) AS s(id, email, password_hash, full_name, phone)
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.email = s.email);

INSERT INTO user_roles (id, user_id, role_id, college_id)
SELECT gen_random_uuid(), u.id, r.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
JOIN roles r ON r.role_name = 'STUDENT'
WHERE u.email LIKE 'student%@ptms.com'
  AND u.email ~ '^student[0-9]{2}@ptms.com'
  AND NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id);

INSERT INTO students (id, user_id, college_id, register_number, department, year_of_study, section, status)
SELECT s.id, u.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', s.register_number, s.department, 3, 'A', 'ACTIVE'
FROM (VALUES
    ('b2100001-0000-4000-8000-000000000001'::uuid, 'student01@ptms.com', 'REG2026101', 'CSE'),
    ('b2100001-0000-4000-8000-000000000002'::uuid, 'student02@ptms.com', 'REG2026102', 'CSE'),
    ('b2100001-0000-4000-8000-000000000003'::uuid, 'student03@ptms.com', 'REG2026103', 'ECE'),
    ('b2100001-0000-4000-8000-000000000004'::uuid, 'student04@ptms.com', 'REG2026104', 'ECE'),
    ('b2100001-0000-4000-8000-000000000005'::uuid, 'student05@ptms.com', 'REG2026105', 'MECH'),
    ('b2100001-0000-4000-8000-000000000006'::uuid, 'student06@ptms.com', 'REG2026106', 'MECH'),
    ('b2100001-0000-4000-8000-000000000007'::uuid, 'student07@ptms.com', 'REG2026107', 'IT'),
    ('b2100001-0000-4000-8000-000000000008'::uuid, 'student08@ptms.com', 'REG2026108', 'IT'),
    ('b2100001-0000-4000-8000-000000000009'::uuid, 'student09@ptms.com', 'REG2026109', 'CSE'),
    ('b2100001-0000-4000-8000-000000000010'::uuid, 'student10@ptms.com', 'REG2026110', 'CSE'),
    ('b2100001-0000-4000-8000-000000000011'::uuid, 'student11@ptms.com', 'REG2026111', 'ECE'),
    ('b2100001-0000-4000-8000-000000000012'::uuid, 'student12@ptms.com', 'REG2026112', 'ECE'),
    ('b2100001-0000-4000-8000-000000000013'::uuid, 'student13@ptms.com', 'REG2026113', 'MECH'),
    ('b2100001-0000-4000-8000-000000000014'::uuid, 'student14@ptms.com', 'REG2026114', 'MECH'),
    ('b2100001-0000-4000-8000-000000000015'::uuid, 'student15@ptms.com', 'REG2026115', 'IT'),
    ('b2100001-0000-4000-8000-000000000016'::uuid, 'student16@ptms.com', 'REG2026116', 'IT'),
    ('b2100001-0000-4000-8000-000000000017'::uuid, 'student17@ptms.com', 'REG2026117', 'CSE'),
    ('b2100001-0000-4000-8000-000000000018'::uuid, 'student18@ptms.com', 'REG2026118', 'ECE'),
    ('b2100001-0000-4000-8000-000000000019'::uuid, 'student19@ptms.com', 'REG2026119', 'MECH'),
    ('b2100001-0000-4000-8000-000000000020'::uuid, 'student20@ptms.com', 'REG2026120', 'IT')
) AS s(id, email, register_number, department)
JOIN users u ON u.email = s.email
WHERE NOT EXISTS (SELECT 1 FROM students st WHERE st.user_id = u.id);

INSERT INTO batch_enrolments (batch_id, student_id, status)
SELECT e.batch_id, st.id, 'ACTIVE'
FROM (VALUES
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student01@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student02@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student03@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student04@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student05@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student06@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student07@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student08@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student09@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'student10@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student11@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student12@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student13@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student14@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student15@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student16@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student17@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student18@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student19@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'student20@ptms.com')
) AS e(batch_id, email)
JOIN users u ON u.email = e.email
JOIN students st ON st.user_id = u.id
WHERE NOT EXISTS (
    SELECT 1 FROM batch_enrolments be
    WHERE be.batch_id = e.batch_id AND be.student_id = st.id AND be.status = 'ACTIVE'
);

INSERT INTO training_sessions (id, batch_id, module_id, classroom_id, session_date, start_time, end_time, status, notes)
SELECT s.id, s.batch_id, s.module_id, '44444444-4444-4444-8444-444444444444',
       CURRENT_DATE + s.day_offset, '09:00', '12:00', 'SCHEDULED', 'Test class for the assigned trainer'
FROM (VALUES
    ('c1100001-0000-4000-8000-000000000001'::uuid, '33333333-3333-4333-8333-333333333331'::uuid, '66666666-6666-4666-8666-666666666601'::uuid, 0),
    ('c1100001-0000-4000-8000-000000000002'::uuid, '33333333-3333-4333-8333-333333333331'::uuid, '66666666-6666-4666-8666-666666666602'::uuid, 1),
    ('c1100001-0000-4000-8000-000000000003'::uuid, '33333333-3333-4333-8333-333333333331'::uuid, '66666666-6666-4666-8666-666666666603'::uuid, 2),
    ('c1100001-0000-4000-8000-000000000004'::uuid, '33333333-3333-4333-8333-333333333331'::uuid, '66666666-6666-4666-8666-666666666604'::uuid, 3),
    ('c1100001-0000-4000-8000-000000000005'::uuid, '33333333-3333-4333-8333-333333333331'::uuid, '66666666-6666-4666-8666-666666666605'::uuid, 4),
    ('c1100001-0000-4000-8000-000000000006'::uuid, '33333333-3333-4333-8333-333333333332'::uuid, '66666666-6666-4666-8666-666666666601'::uuid, 0),
    ('c1100001-0000-4000-8000-000000000007'::uuid, '33333333-3333-4333-8333-333333333332'::uuid, '66666666-6666-4666-8666-666666666602'::uuid, 1),
    ('c1100001-0000-4000-8000-000000000008'::uuid, '33333333-3333-4333-8333-333333333332'::uuid, '66666666-6666-4666-8666-666666666603'::uuid, 2),
    ('c1100001-0000-4000-8000-000000000009'::uuid, '33333333-3333-4333-8333-333333333332'::uuid, '66666666-6666-4666-8666-666666666604'::uuid, 3),
    ('c1100001-0000-4000-8000-000000000010'::uuid, '33333333-3333-4333-8333-333333333332'::uuid, '66666666-6666-4666-8666-666666666605'::uuid, 4)
) AS s(id, batch_id, module_id, day_offset)
WHERE NOT EXISTS (SELECT 1 FROM training_sessions ts WHERE ts.id = s.id);

INSERT INTO session_teacher_assignments (session_id, teacher_id, assignment_type)
SELECT a.session_id, t.id, 'PRIMARY'
FROM (VALUES
    ('c1100001-0000-4000-8000-000000000001'::uuid, 'trainer01@ptms.com'),
    ('c1100001-0000-4000-8000-000000000002'::uuid, 'trainer02@ptms.com'),
    ('c1100001-0000-4000-8000-000000000003'::uuid, 'trainer03@ptms.com'),
    ('c1100001-0000-4000-8000-000000000004'::uuid, 'trainer04@ptms.com'),
    ('c1100001-0000-4000-8000-000000000005'::uuid, 'trainer05@ptms.com'),
    ('c1100001-0000-4000-8000-000000000006'::uuid, 'trainer06@ptms.com'),
    ('c1100001-0000-4000-8000-000000000007'::uuid, 'trainer07@ptms.com'),
    ('c1100001-0000-4000-8000-000000000008'::uuid, 'trainer08@ptms.com'),
    ('c1100001-0000-4000-8000-000000000009'::uuid, 'trainer09@ptms.com'),
    ('c1100001-0000-4000-8000-000000000010'::uuid, 'trainer10@ptms.com')
) AS a(session_id, email)
JOIN users u ON u.email = a.email
JOIN teachers t ON t.user_id = u.id
WHERE NOT EXISTS (
    SELECT 1 FROM session_teacher_assignments sta
    WHERE sta.session_id = a.session_id AND sta.teacher_id = t.id
);

