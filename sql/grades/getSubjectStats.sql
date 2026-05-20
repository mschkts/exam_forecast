SELECT 
    g.subject_name,
    AVG(g.score) as avg_score,
    MIN(g.score) as min_score,
    MAX(g.score) as max_score,
    COUNT(g.id) as count
FROM grades g
JOIN sessions s ON g.session_id = s.id
WHERE s.user_id = ?
GROUP BY g.subject_name
ORDER BY avg_score ASC
