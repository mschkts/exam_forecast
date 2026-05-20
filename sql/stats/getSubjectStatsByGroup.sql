SELECT 
    u.group_name,
    g.subject_name,
    AVG(g.score) as avg_score,
    COUNT(DISTINCT u.id) as students_count,
    COUNT(CASE WHEN g.score >= 60 THEN 1 END) as passed_count,
    COUNT(CASE WHEN g.score < 60 THEN 1 END) as failed_count
FROM users u
JOIN sessions s ON u.id = s.user_id
JOIN grades g ON s.id = g.session_id
WHERE u.role = 'student' 
  AND u.group_name = ?
  AND g.subject_name = ?
GROUP BY u.group_name, g.subject_name
