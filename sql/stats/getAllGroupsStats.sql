SELECT 
    u.group_name,
    COUNT(DISTINCT u.id) as students_count,
    AVG(g.score) as group_avg_score,
    COUNT(DISTINCT s.id) as total_sessions,
    COUNT(g.id) as total_grades
FROM users u
JOIN sessions s ON u.id = s.user_id
JOIN grades g ON s.id = g.session_id
WHERE u.role = 'student' AND u.group_name IS NOT NULL AND u.group_name != ''
GROUP BY u.group_name
ORDER BY group_avg_score DESC
