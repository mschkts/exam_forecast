const { getGradeInfo, predictNextScore, getLevelDescription } = require('./ratingSystem');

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

function getSessionAvg(session) {
    if (!session.grades || session.grades.length === 0) return 0;
    const sum = session.grades.reduce((acc, g) => acc + g.score, 0);
    return Math.round(sum / session.grades.length);
}

// Проверка стипендии — только экзамены
function checkScholarship(session) {
    if (!session.grades || session.grades.length === 0) {
        return { status: 'none', message: 'Нет данных' };
    }
    
    const exams = session.grades.filter(g => g.assessment_type !== 'credit');
    
    if (exams.length === 0) {
        return { 
            status: 'no_exams', 
            message: 'В этой сессии нет экзаменов' 
        };
    }
    
    const hasDebt = exams.some(e => e.score < 50);
    const hasSatisfactory = exams.some(e => e.score >= 60 && e.score < 75);
    const allExcellent = exams.every(e => e.score >= 90);
    const allGoodOrBetter = exams.every(e => e.score >= 75);
    
    if (hasDebt) {
        return { 
            status: 'none', 
            message: 'У вас есть долг — стипендия не назначается' 
        };
    }
    
    if (hasSatisfactory) {
        return { 
            status: 'none', 
            message: 'Есть сданные экзамены на удовлетворительно — стипендия не назначается' 
        };
    }
    
    if (allExcellent) {
        return { 
            status: 'increased', 
            message: 'Все экзамены на "отлично" — вы получаете повышенную стипендию!' 
        };
    }
    
    if (allGoodOrBetter) {
        return { 
            status: 'regular', 
            message: 'Все экзамены на "хорошо" и "отлично" — стипендия сохраняется' 
        };
    }
    
    return { status: 'none', message: 'Стипендия не назначена' };
}

// Генерация совета по улучшению на основе слабых предметов
function generateAdvice(session) {
    if (!session.grades || session.grades.length === 0) return '';
    
    const avg = getSessionAvg(session);
    
    // Находим самые слабые предметы (оценка ниже 75)
    const weakGrades = session.grades
        .filter(g => g.score < 75)
        .sort((a, b) => a.score - b.score)
        .slice(0, 3);
    
    // Список слабых предметов текстом
    let weakList = '';
    if (weakGrades.length > 0) {
        weakList = weakGrades.map(g => {
            const name = g.subject_name || g.name || g.subject || 'Предмет';
            return `${name} (${g.score})`;
        }).join(', ');
    }
    
    if (avg >= 90) {
        return `🌟 Превосходный результат! Вы — отличник. Рекомендуем участвовать в олимпиадах, научных конференциях и претендовать на повышенную стипендию.`;
    } else if (avg >= 75) {
        if (weakGrades.length > 0) {
            return `👏 Вы молодец, результат хороший! Но есть к чему стремиться. Для выхода на "отлично" (90+) подтяните: ${weakList}. Рекомендуем: более глубокая проработка этих тем, дополнительные задания, консультации с преподавателями.`;
        } else {
            return `👏 Вы молодец, результат хороший! Для выхода на "отлично" (90+) продолжайте в том же духе и уделите внимание дополнительным заданиям.`;
        }
    } else if (avg >= 60) {
        if (weakGrades.length > 0) {
            return `📚 Средний результат — удовлетворительно. Есть к чему стремиться! Слабые места: ${weakList}. Рекомендуем: составить план подготовки, выделить ежедневное время на учёбу, разобрать типовые задания, посетить консультации преподавателей.`;
        } else {
            return `📚 Средний результат — удовлетворительно. Рекомендуем: составить план подготовки и уделить больше времени сложным темам.`;
        }
    } else if (avg >= 50) {
        if (weakGrades.length > 0) {
            return `⚠️ Вы сдали сессию, но на минимальный балл. Обратите особое внимание на: ${weakList}. Рекомендуем: увеличить время подготовки, заниматься дополнительно, обратиться за помощью к одногруппникам-отличникам.`;
        } else {
            return `⚠️ Вы сдали сессию, но на минимальный балл. Рекомендуем увеличить время подготовки и посетить дополнительные занятия.`;
        }
    } else {
        if (weakGrades.length > 0) {
            return `🚨 Критическая ситуация! Есть несданные предметы: ${weakList}. Необходимо: обратиться к преподавателю для пересдачи, составить индивидуальный план подготовки.`;
        } else {
            return `🚨 Критическая ситуация! Обратитесь к преподавателю для консультации и составления плана подготовки.`;
        }
    }
}

function analyzeSemesters(sessions) {
    const analysis = [];
    
    const sorted = [...sessions].sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.semester - b.semester;
    });
    
    for (let i = 0; i < sorted.length; i++) {
        const current = sorted[i];
        const currentAvg = getSessionAvg(current);
        const scholarship = checkScholarship(current);
        const advice = generateAdvice(current);
        
        const item = {
            semester: current.semester,
            year: current.year,
            avg: currentAvg,
            scholarship: scholarship,
            advice: advice,
            dynamics: null
        };
        
        if (i > 0) {
            const prev = sorted[i - 1];
            const prevAvg = getSessionAvg(prev);
            const diff = currentAvg - prevAvg;
            
            if (diff > 3) {
                item.dynamics = {
                    type: 'up',
                    message: `📈 Ваш средний балл вырос на ${diff} по сравнению с ${prev.semester} семестром ${prev.year} года (было ${prevAvg}, стало ${currentAvg}). Вы молодец, продолжайте в том же духе!`
                };
            } else if (diff < -3) {
                item.dynamics = {
                    type: 'down',
                    message: `📉 Ваша успеваемость снизилась на ${Math.abs(diff)} баллов по сравнению с ${prev.semester} семестром ${prev.year} года (было ${prevAvg}, стало ${currentAvg}). Не расстраивайтесь — всё можно исправить! Рекомендуем пересмотреть подход к подготовке.`
                };
            } else {
                item.dynamics = {
                    type: 'stable',
                    message: `➡️ Ваш средний балл остался примерно на том же уровне (было ${prevAvg}, стало ${currentAvg}). Стабильный результат — тоже неплохо, но всегда есть куда расти!`
                };
            }
        } else {
            item.dynamics = {
                type: 'first',
                message: `🎓 Это ваша первая сессия в системе. Будем отслеживать динамику успеваемости!`
            };
        }
        
        analysis.push(item);
    }
    
    return analysis.reverse();
}

function generateRecommendations(subjectStats, overallAvg) {
    const recommendations = [];
    
    const criticalSubjects = subjectStats.filter(s => s.avg_score < 50);
    const weakSubjects = subjectStats.filter(s => s.avg_score >= 50 && s.avg_score < 60);
    const mediumSubjects = subjectStats.filter(s => s.avg_score >= 60 && s.avg_score < 75);
    const strongSubjects = subjectStats.filter(s => s.avg_score >= 75 && s.avg_score < 90);
    const excellentSubjects = subjectStats.filter(s => s.avg_score >= 90);
    
    if (criticalSubjects.length > 0) {
        recommendations.push({
            type: 'critical',
            title: '🚨 Не сдано',
            subjects: criticalSubjects,
            advice: 'Эти предметы не сданы. Обратитесь к преподавателю для пересдачи.'
        });
    }
    
    if (weakSubjects.length > 0) {
        recommendations.push({
            type: 'warning',
            title: '⚠️ Сдано на минимальный балл (50-59, оценка E)',
            subjects: weakSubjects,
            advice: 'Вы сдали, но с минимальным баллом. Подтяните до 60-75.'
        });
    }
    
    if (mediumSubjects.length > 0) {
        recommendations.push({
            type: 'info',
            title: '📚 Удовлетворительно (60-74 балла)',
            subjects: mediumSubjects,
            advice: 'Для повышения до "хорошо" нужно 75+ баллов.'
        });
    }
    
    if (strongSubjects.length > 0) {
        recommendations.push({
            type: 'success',
            title: '👍 Хорошо (75-89 баллов)',
            subjects: strongSubjects,
            advice: 'Для выхода на "отлично" нужно 90+ баллов.'
        });
    }
    
    if (excellentSubjects.length > 0) {
        recommendations.push({
            type: 'excellent',
            title: '🏆 Отлично (90+ баллов)',
            subjects: excellentSubjects,
            advice: 'Превосходный результат!'
        });
    }
    
    return recommendations;
}

module.exports = { 
    calculateOverallAvg,
    generateRecommendations,
    predictNextScore,
    analyzeSemesters,
    getSessionAvg,
    checkScholarship,
    generateAdvice
};
