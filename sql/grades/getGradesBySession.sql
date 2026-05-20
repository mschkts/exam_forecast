SELECT id, subject_name, score
FROM grades
WHERE session_id = ?
ORDER BY subject_name
