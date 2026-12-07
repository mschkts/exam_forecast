SELECT 
    s.semester,
    s.year,
    g.subject_name,
    g.assessment_type,
    AVG(g.score) as avg_score,
    MIN(g.score) as min_score,
    MAX(g.score) as max_score,
    COUNT(g.id) as count
FROM grades g
JOIN sessions s ON g.session_id = s.id
WHERE s.user_id = ?
GROUP BY s.year, s.semester, g.subject_name, g.assessment_type
ORDER BY s.year ASC, s.semester ASC, g.subject_name ASC
