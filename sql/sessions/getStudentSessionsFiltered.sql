SELECT 
    s.id as session_id, 
    s.semester, 
    s.year, 
    g.id as grade_id, 
    g.subject_name, 
    g.score,
    g.assessment_type
FROM sessions s
LEFT JOIN grades g ON s.id = g.session_id
WHERE s.user_id = ? AND s.semester = ? AND s.year = ?
ORDER BY g.subject_name
