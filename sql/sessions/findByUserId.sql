SELECT id, semester, year, avg_score 
FROM sessions 
WHERE user_id = ? 
ORDER BY year ASC, semester ASC
