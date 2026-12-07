SELECT id, subject_name, score, assessment_type
FROM grades
WHERE session_id = ?
ORDER BY subject_name
