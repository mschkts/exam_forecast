const { getGradeInfo, predictNextScore, getLevelDescription } = require('./ratingSystem');

// Расчёт общего среднего балла по всем дисциплинам
function calculateOverallAvg(sessionsData) {
    let totalScores = 0;
    let scoreCount = 0;
    
    for (const session of sessionsData) {
        if (session.grades) {
            for (const grade of session.grades) {
                totalScores += grade.score;
                scoreCount++;
            }
        }
    }
    
    return scoreCount > 0 ? Math.round(totalScores / scoreCount) : 0;
}

// Генерация рекомендаций на основе рейтинговой системы
function generateRecommendations(subjectStats, overallAvg) {
    const recommendations = [];
    
    // Находим проблемные предметы (ниже 60 баллов)
    const criticalSubjects = subjectStats.filter(s => s.avg_score < 50);
    const weakSubjects = subjectStats.filter(s => s.avg_score >= 50 && s.avg_score < 60);
    const mediumSubjects = subjectStats.filter(s => s.avg_score >= 60 && s.avg_score < 75);
    const strongSubjects = subjectStats.filter(s => s.avg_score >= 75 && s.avg_score < 90);
    const excellentSubjects = subjectStats.filter(s => s.avg_score >= 90);
    
    if (criticalSubjects.length > 0) {
        recommendations.push({
            type: 'critical',
            title: '🚨 Критически низкие результаты (менее 50 баллов)',
            subjects: criticalSubjects,
            advice: 'Это предметы, по которым вы получили F или FX. Обратитесь к преподавателю для выяснения возможности пересдачи. Необходимо полностью пересмотреть подход к изучению этих дисциплин.'
        });
    }
    
    if (weakSubjects.length > 0) {
        recommendations.push({
            type: 'warning',
            title: '⚠️ Требуют внимания (50-59 баллов - оценка E)',
            subjects: weakSubjects,
            advice: 'У вас есть возможность пересдачи (E). Рекомендуем: дополнительные консультации, регулярные занятия, разбор типовых заданий.'
        });
    }
    
    if (mediumSubjects.length > 0) {
        recommendations.push({
            type: 'info',
            title: '📚 Можно улучшить (60-74 балла)',
            subjects: mediumSubjects,
            advice: 'Попадание в интервал D или C- — это удовлетворительно. Для повышения до C+ и выше нужно набрать 77+ баллов. Сфокусируйтесь на заданиях с наибольшим весом в рейтинге.'
        });
    }
    
    if (strongSubjects.length > 0) {
        recommendations.push({
            type: 'success',
            title: '👍 Хорошие результаты (75-89 баллов)',
            subjects: strongSubjects,
            advice: 'Это оценка B или C+. Вы хорошо работаете. Для выхода на A- (90+ баллов) обратите внимание на качество оформления работ и дополнительные задания.'
        });
    }
    
    if (excellentSubjects.length > 0) {
        recommendations.push({
            type: 'excellent',
            title: '🏆 Отличные результаты (90+ баллов)',
            subjects: excellentSubjects,
            advice: 'Это уровень A-, A или A+. Поздравляем! Продолжайте в том же духе. Поделитесь опытом с одногруппниками.'
        });
    }
    
    // Общие рекомендации по среднему баллу
    if (overallAvg < 50) {
        recommendations.push({
            type: 'general critical',
            title: '📢 СРОЧНЫЕ МЕРЫ',
            advice: `Ваш средний балл (${overallAvg}) ниже 50 — это уровень F. Немедленно обратитесь к академическому руководителю. Возможно потребуется индивидуальный план обучения.`
        });
    } else if (overallAvg < 60) {
        recommendations.push({
            type: 'general warning',
            title: '📢 Нужна пересдача',
            advice: `Средний балл ${overallAvg} (оценка E). У вас есть возможность повысить результаты через пересдачу. Сосредоточьтесь на предметах с наименьшими баллами.`
        });
    } else if (overallAvg < 70) {
        recommendations.push({
            type: 'general info',
            title: '🎯 Цель — повышение до 75+ (хорошо)',
            advice: `Ваш средний балл ${overallAvg} — это удовлетворительно (D-С+). Для выхода на "хорошо" (B) нужно набрать 83+ баллов. Увеличьте время на самостоятельную работу.`
        });
    } else if (overallAvg < 85) {
        recommendations.push({
            type: 'general success',
            title: '🌟 На пути к отлично',
            advice: `Средний балл ${overallAvg} — это "хорошо" (B/B+). Для "отлично" (A-) нужно 90+ баллов. Участвуйте в олимпиадах и конференциях для дополнительных баллов.`
        });
    } else {
        recommendations.push({
            type: 'general excellent',
            title: '🏅 Отличник!',
            advice: `Средний балл ${overallAvg} — это "отлично" (A-/A/A+). Рекомендуем претендовать на повышенную стипендию и участие в грантовых программах.`
        });
    }
    
    return recommendations;
}

module.exports = { 
    calculateOverallAvg,
    generateRecommendations,
    predictNextScore
};
