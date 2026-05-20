SELECT 
    u.group_name,
    u.username,
    AVG(g.score) as avg_score,
    COUNT(DISTINCT s.id) as sessions_count,
    COUNT(g.id) as grades_count
FROM users u
JOIN sessions s ON u.id = s.user_id
JOIN grades g ON s.id = g.session_id
WHERE u.role = 'student' AND u.group_name = ?
GROUP BY u.id
ORDER BY avg_score DESC
