SELECT 
    g.subject_name,
    AVG(g.score) as avg_score,
    COUNT(DISTINCT u.id) as students_count,
    MIN(g.score) as min_score,
    MAX(g.score) as max_score
FROM users u
JOIN sessions s ON u.id = s.user_id
JOIN grades g ON s.id = g.session_id
WHERE u.role = 'student'
GROUP BY g.subject_name
ORDER BY avg_score ASC
