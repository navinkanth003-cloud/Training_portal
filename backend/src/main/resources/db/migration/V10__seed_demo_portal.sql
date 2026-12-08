-- Demo college admin, trainer, programme, batches, and a few students.
-- Password for every seeded account is Admin@123.

UPDATE user_roles ur
SET college_id = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
WHERE ur.user_id = u.id
  AND u.email = 'admin@ptms.com'
  AND ur.college_id IS NULL;

INSERT INTO users (id, email, password_hash, full_name, phone, status, email_verified)
SELECT 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'college@ptms.com',
       '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6',
       'College Administrator', '9830001002', 'ACTIVE', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'college@ptms.com');

INSERT INTO users (id, email, password_hash, full_name, phone, status, email_verified)
SELECT 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'teacher@ptms.com',
       '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6',
       'Ananya Sen', '9830001101', 'ACTIVE', TRUE
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'teacher@ptms.com');

INSERT INTO user_roles (id, user_id, role_id, college_id)
SELECT gen_random_uuid(), u.id, r.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
JOIN roles r ON r.role_name = 'COLLEGE_ADMIN'
WHERE u.email = 'college@ptms.com'
  AND NOT EXISTS (
      SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id
  );

INSERT INTO user_roles (id, user_id, role_id, college_id)
SELECT gen_random_uuid(), u.id, r.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
JOIN roles r ON r.role_name = 'TEACHER'
WHERE u.email = 'teacher@ptms.com'
  AND NOT EXISTS (
      SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id
  );

INSERT INTO teachers (id, user_id, qualification, experience_years, specialization, status)
SELECT 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a66', u.id, 'MA English, CELTA', 8, 'Foundations of communication', 'ACTIVE'
FROM users u
WHERE u.email = 'teacher@ptms.com'
  AND NOT EXISTS (SELECT 1 FROM teachers t WHERE t.user_id = u.id);

INSERT INTO programmes (id, college_id, name, level, total_hours, start_date, end_date, default_batch_size, status)
SELECT '11111111-1111-4111-8111-111111111111', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
       'Communication Skills Development Programme', 'Beginner', 30,
       CURRENT_DATE, CURRENT_DATE + 14, 40, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM programmes WHERE id = '11111111-1111-4111-8111-111111111111');

INSERT INTO curriculum_versions (id, programme_id, version_number, status, published_at)
SELECT '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 1, 'PUBLISHED', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM curriculum_versions WHERE id = '22222222-2222-4222-8222-222222222222');

INSERT INTO curriculum_modules (id, curriculum_version_id, day_number, title, duration_hours, objectives, teaching_notes)
SELECT v.id, '22222222-2222-4222-8222-222222222222', v.day_number, v.title, 3, v.objectives, v.notes
FROM (VALUES
    ('66666666-6666-4666-8666-666666666601'::uuid, 1, 'Introduction to Communication Skills', 'Understand the communication loop and speaking barriers.', 'Open with a paired introduction.'),
    ('66666666-6666-4666-8666-666666666602'::uuid, 2, 'Basic English Speaking and Vocabulary', 'Use everyday workplace sentences with confidence.', 'Drill sentence starters aloud.'),
    ('66666666-6666-4666-8666-666666666603'::uuid, 3, 'Listening Skills', 'Practise active listening and clarification questions.', 'Use a short recorded talk.'),
    ('66666666-6666-4666-8666-666666666604'::uuid, 4, 'Speaking Skills and Pronunciation', 'Work on stress, pace, and clear pronunciation.', 'Record a one-minute read-aloud.'),
    ('66666666-6666-4666-8666-666666666605'::uuid, 5, 'Non-Verbal Communication and Body Language', 'Use posture, eye contact, and gesture at work.', 'Peer observation in pairs.'),
    ('66666666-6666-4666-8666-666666666606'::uuid, 6, 'Interpersonal and Social Communication', 'Handle disagreement without shutting the other person down.', 'Role-play a workplace conflict.'),
    ('66666666-6666-4666-8666-666666666607'::uuid, 7, 'Reading and Writing Skills', 'Write a short professional email.', 'Edit a weak email together.'),
    ('66666666-6666-4666-8666-666666666608'::uuid, 8, 'Group Discussion and Team Communication', 'Open, build, and close a group discussion.', 'Six-minute group discussion.'),
    ('66666666-6666-4666-8666-666666666609'::uuid, 9, 'Presentation Skills and Interview Skills', 'Deliver a two-minute pitch and answer a behavioural question.', 'Panel of three peers.'),
    ('66666666-6666-4666-8666-666666666610'::uuid, 10, 'Practical Communication and Final Assessment', 'Complete the speaking rubric and post-training check.', 'Score each learner against the rubric.')
) AS v(id, day_number, title, objectives, notes)
WHERE NOT EXISTS (SELECT 1 FROM curriculum_modules WHERE id = v.id);

INSERT INTO module_topics (module_id, topic_name, description, sort_order)
SELECT m.id, m.title, m.objectives, 1
FROM curriculum_modules m
WHERE m.curriculum_version_id = '22222222-2222-4222-8222-222222222222'
  AND NOT EXISTS (SELECT 1 FROM module_topics t WHERE t.module_id = m.id);

INSERT INTO batches (id, programme_id, batch_name, capacity, status)
SELECT '33333333-3333-4333-8333-333333333331', '11111111-1111-4111-8111-111111111111', 'Batch A', 40, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM batches WHERE id = '33333333-3333-4333-8333-333333333331');

INSERT INTO batches (id, programme_id, batch_name, capacity, status)
SELECT '33333333-3333-4333-8333-333333333332', '11111111-1111-4111-8111-111111111111', 'Batch B', 40, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM batches WHERE id = '33333333-3333-4333-8333-333333333332');

INSERT INTO classrooms (id, college_id, room_name, capacity, status)
SELECT '44444444-4444-4444-8444-444444444444', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Hall 101', 45, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM classrooms WHERE id = '44444444-4444-4444-8444-444444444444');

INSERT INTO users (id, email, password_hash, full_name, phone, status, email_verified)
SELECT s.id, s.email, '$2a$10$4OH57eYg9OL/ecFEwi./u.THbsGnal7dImowHNb1iVjqSzXEHeFO6', s.full_name, s.phone, 'ACTIVE', TRUE
FROM (VALUES
    ('77777777-7777-4777-8777-777777777701'::uuid, 'aarav.sharma@ptms.com', 'Aarav Sharma', '9810000001'),
    ('77777777-7777-4777-8777-777777777702'::uuid, 'ananya.verma@ptms.com', 'Ananya Verma', '9810000002'),
    ('77777777-7777-4777-8777-777777777703'::uuid, 'rohan.patel@ptms.com', 'Rohan Patel', '9810000003'),
    ('77777777-7777-4777-8777-777777777704'::uuid, 'priya.nair@ptms.com', 'Priya Nair', '9810000004')
) AS s(id, email, full_name, phone)
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.email = s.email);

INSERT INTO user_roles (id, user_id, role_id, college_id)
SELECT gen_random_uuid(), u.id, r.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'
FROM users u
JOIN roles r ON r.role_name = 'STUDENT'
WHERE u.email IN ('aarav.sharma@ptms.com', 'ananya.verma@ptms.com', 'rohan.patel@ptms.com', 'priya.nair@ptms.com')
  AND NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id);

INSERT INTO students (id, user_id, college_id, register_number, department, year_of_study, section, status)
SELECT s.id, u.id, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', s.register_number, s.department, 3, 'A', 'ACTIVE'
FROM (VALUES
    ('88888888-8888-4888-8888-888888888801'::uuid, 'aarav.sharma@ptms.com', 'REG2026001', 'CSE'),
    ('88888888-8888-4888-8888-888888888802'::uuid, 'ananya.verma@ptms.com', 'REG2026002', 'ECE'),
    ('88888888-8888-4888-8888-888888888803'::uuid, 'rohan.patel@ptms.com', 'REG2026003', 'MECH'),
    ('88888888-8888-4888-8888-888888888804'::uuid, 'priya.nair@ptms.com', 'REG2026004', 'IT')
) AS s(id, email, register_number, department)
JOIN users u ON u.email = s.email
WHERE NOT EXISTS (SELECT 1 FROM students st WHERE st.user_id = u.id);

INSERT INTO batch_enrolments (batch_id, student_id, status)
SELECT e.batch_id, st.id, 'ACTIVE'
FROM (VALUES
    ('33333333-3333-4333-8333-333333333331'::uuid, 'aarav.sharma@ptms.com'),
    ('33333333-3333-4333-8333-333333333331'::uuid, 'ananya.verma@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'rohan.patel@ptms.com'),
    ('33333333-3333-4333-8333-333333333332'::uuid, 'priya.nair@ptms.com')
) AS e(batch_id, email)
JOIN users u ON u.email = e.email
JOIN students st ON st.user_id = u.id
WHERE NOT EXISTS (
    SELECT 1 FROM batch_enrolments be
    WHERE be.batch_id = e.batch_id AND be.student_id = st.id AND be.status = 'ACTIVE'
);

INSERT INTO training_sessions (id, batch_id, module_id, classroom_id, session_date, start_time, end_time, status, notes)
SELECT '55555555-5555-4555-8555-555555555551', '33333333-3333-4333-8333-333333333331',
       '66666666-6666-4666-8666-666666666601', '44444444-4444-4444-8444-444444444444',
       CURRENT_DATE, '09:00', '12:00', 'SCHEDULED', 'Opening session for Batch A'
WHERE NOT EXISTS (SELECT 1 FROM training_sessions WHERE id = '55555555-5555-4555-8555-555555555551');

INSERT INTO training_sessions (id, batch_id, module_id, classroom_id, session_date, start_time, end_time, status, notes)
SELECT '55555555-5555-4555-8555-555555555552', '33333333-3333-4333-8333-333333333332',
       '66666666-6666-4666-8666-666666666601', '44444444-4444-4444-8444-444444444444',
       CURRENT_DATE - 1, '09:00', '12:00', 'COMPLETED', 'Completed introduction for Batch B'
WHERE NOT EXISTS (SELECT 1 FROM training_sessions WHERE id = '55555555-5555-4555-8555-555555555552');

INSERT INTO session_teacher_assignments (session_id, teacher_id, assignment_type)
SELECT s.id, t.id, 'PRIMARY'
FROM training_sessions s
JOIN teachers t ON t.user_id = (SELECT id FROM users WHERE email = 'teacher@ptms.com')
WHERE s.id IN ('55555555-5555-4555-8555-555555555551', '55555555-5555-4555-8555-555555555552')
  AND NOT EXISTS (
      SELECT 1 FROM session_teacher_assignments sta
      WHERE sta.session_id = s.id AND sta.teacher_id = t.id
  );

INSERT INTO student_feedback (student_id, session_id, rating, trainer_rating, course_rating, comments, is_anonymous)
SELECT st.id, '55555555-5555-4555-8555-555555555552', 5, 5, 4,
       'The pair work made it easier to speak. Please keep the pace like this.', FALSE
FROM students st
JOIN users u ON u.id = st.user_id
WHERE u.email = 'rohan.patel@ptms.com'
  AND NOT EXISTS (
      SELECT 1 FROM student_feedback f
      WHERE f.session_id = '55555555-5555-4555-8555-555555555552' AND f.student_id = st.id
  );

INSERT INTO assignments (id, module_id, batch_id, title, description, instructions, due_at, allow_resubmission, status, created_by_user)
SELECT '99999999-9999-4999-8999-999999999991', '66666666-6666-4666-8666-666666666602',
       '33333333-3333-4333-8333-333333333331',
       'Self-introduction in eight sentences',
       'Write and practise a workplace self-introduction.',
       'Submit the script in the text box. Speak it once in the next session.',
       CURRENT_TIMESTAMP + INTERVAL '7 days', TRUE, 'PUBLISHED',
       (SELECT id FROM users WHERE email = 'teacher@ptms.com')
WHERE NOT EXISTS (SELECT 1 FROM assignments WHERE id = '99999999-9999-4999-8999-999999999991');

INSERT INTO assessment_templates (id, programme_id, title, assessment_type, max_marks, time_limit_minutes, status, created_by_user)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111',
       'Speaking fluency rubric', 'MODULE', 20, 15, 'PUBLISHED',
       (SELECT id FROM users WHERE email = 'admin@ptms.com')
WHERE NOT EXISTS (SELECT 1 FROM assessment_templates WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');

INSERT INTO assessment_criteria (id, template_id, criterion_name, max_marks, description, sort_order)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
       'Clarity and pace', 10, 'Speech is understandable and not rushed.', 1
WHERE NOT EXISTS (SELECT 1 FROM assessment_criteria WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');

INSERT INTO notifications (user_id, title, message, type)
SELECT u.id, 'Portal is ready', 'Sign in and open Attendance to mark today''s Batch A session.', 'INFO'
FROM users u
WHERE u.email IN ('admin@ptms.com', 'college@ptms.com', 'teacher@ptms.com')
  AND NOT EXISTS (
      SELECT 1 FROM notifications n WHERE n.user_id = u.id AND n.title = 'Portal is ready'
  );
