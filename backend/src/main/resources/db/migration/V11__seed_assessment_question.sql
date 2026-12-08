-- A question on the seeded speaking assessment so a student can submit an attempt.
INSERT INTO assessment_questions (
    id, template_id, question_text, question_type, marks, sort_order, created_at, updated_at
)
SELECT
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'In three or four sentences, introduce yourself for a placement interview.',
    'PARAGRAPH',
    10,
    1,
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM assessment_questions WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'
);
