function getGradeInfo(score) {
    if (score >= 98 && score <= 100) {
        return { ects: 'A+', traditional: 'отлично', description: 'Работа высокого качества' };
    } else if (score >= 93 && score <= 97) {
        return { ects: 'A', traditional: 'отлично', description: 'Теоретическое содержание освоено полностью' };
    } else if (score >= 90 && score <= 92) {
        return { ects: 'A–', traditional: 'отлично', description: 'Уровень выполнения близок к максимальному' };
    } else if (score >= 87 && score <= 89) {
        return { ects: 'B+', traditional: 'хорошо', description: 'Работа хорошая' };
    } else if (score >= 83 && score <= 86) {
        return { ects: 'B', traditional: 'хорошо', description: 'Теоретическое содержание освоено полностью' };
    } else if (score >= 80 && score <= 82) {
        return { ects: 'B–', traditional: 'хорошо', description: 'Качество выполнения близко к максимальному' };
    } else if (score >= 77 && score <= 79) {
        return { ects: 'C+', traditional: 'удовлетворительно', description: 'Уровень отвечает основным требованиям' };
    } else if (score >= 73 && score <= 76) {
        return { ects: 'C', traditional: 'удовлетворительно', description: 'Теоретическое содержание освоено' };
    } else if (score >= 70 && score <= 72) {
        return { ects: 'C–', traditional: 'удовлетворительно', description: 'Некоторые задания содержат ошибки' };
    } else if (score >= 67 && score <= 69) {
        return { ects: 'D+', traditional: 'удовлетворительно', description: 'Теоретическое содержание освоено частично' };
    } else if (score >= 63 && score <= 66) {
        return { ects: 'D', traditional: 'удовлетворительно', description: 'Пробелы не носят существенного характера' };
    } else if (score >= 60 && score <= 62) {
        return { ects: 'D–', traditional: 'удовлетворительно', description: 'Большинство заданий выполнено' };
    } else if (score >= 50 && score <= 59) {
        // ✅ 50-59 = сдал, просто низкий балл (E)
        return { ects: 'E', traditional: 'удовлетворительно', description: 'Сдано с минимальным баллом' };
    } else if (score >= 25 && score <= 49) {
        return { ects: 'FX', traditional: 'неудовлетворительно', description: 'Возможна пересдача' };
    } else {
        return { ects: 'F', traditional: 'неудовлетворительно', description: 'Курс не освоен' };
    }
}

// Получить результат с учётом типа аттестации
function getAssessmentResult(score, assessmentType) {
    if (assessmentType === 'credit') {
        // Зачёт: 50+ = зачтено
        if (score >= 50) {
            return {
                status: 'Зачтено',
                ects: 'Зачтено',
                traditional: 'Зачтено',
                color: 'score-high',
                passed: true,
                description: 'Зачёт сдан'
            };
        } else {
            return {
                status: 'Не зачтено',
                ects: 'Не зачтено',
                traditional: 'Не зачтено',
                color: 'score-low',
                passed: false,
                description: 'Зачёт не сдан'
            };
        }
    } else {
        // Экзамен
        const info = getGradeInfo(score);
        let color = 'score-low';
        if (score >= 75) color = 'score-high';
        else if (score >= 50) color = 'score-mid'; // 50+ = сдано
        // <50 = score-low (не сдано)
        
        return {
            status: info.traditional,
            ects: info.ects,
            traditional: info.traditional,
            color: color,
            passed: score >= 50,
            description: info.description
        };
    }
}

function convertTo100Scale(grade5) {
    const mapping = { 5: 93, 4: 75, 3: 60, 2: 40 };
    return mapping[grade5] || grade5 * 20;
}

function predictNextScore(scores) {
    const n = scores.length;
    if (n === 0) return 70;
    if (n === 1) return scores[0];
    
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
        sumX += i;
        sumY += scores[i];
        sumXY += i * scores[i];
        sumX2 += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    let prediction = slope * n + intercept;
    return Math.min(100, Math.max(0, Math.round(prediction)));
}

function getLevelDescription(avgScore) {
    if (avgScore >= 90) return 'высокий';
    if (avgScore >= 75) return 'хороший';
    if (avgScore >= 60) return 'средний';
    if (avgScore >= 50) return 'низкий';
    return 'критический';
}

module.exports = { 
    getGradeInfo, 
    getAssessmentResult,
    convertTo100Scale, 
    predictNextScore,
    getLevelDescription
};
