// Система перевода рейтинговых баллов в оценки ECTS и традиционную

function getGradeInfo(score) {
    // score от 0 до 100
    if (score >= 98 && score <= 100) {
        return { ects: 'A+', traditional: 'отлично', description: 'Работа высокого качества, уровень выполнения отвечает всем требованиям' };
    } else if (score >= 93 && score <= 97) {
        return { ects: 'A', traditional: 'отлично', description: 'Теоретическое содержание освоено полностью, учебные задания выполнены качественно' };
    } else if (score >= 90 && score <= 92) {
        return { ects: 'A–', traditional: 'отлично', description: 'Уровень выполнения близок к максимальному' };
    } else if (score >= 87 && score <= 89) {
        return { ects: 'B+', traditional: 'хорошо', description: 'Работа хорошая, выполнено большинство требований' };
    } else if (score >= 83 && score <= 86) {
        return { ects: 'B', traditional: 'хорошо', description: 'Теоретическое содержание освоено полностью' };
    } else if (score >= 80 && score <= 82) {
        return { ects: 'B–', traditional: 'хорошо', description: 'Качество выполнения большинства заданий близко к максимальному' };
    } else if (score >= 77 && score <= 79) {
        return { ects: 'C+', traditional: 'удовлетворительно', description: 'Уровень отвечает основным требованиям' };
    } else if (score >= 73 && score <= 76) {
        return { ects: 'C', traditional: 'удовлетворительно', description: 'Теоретическое содержание освоено, но есть ошибки' };
    } else if (score >= 70 && score <= 72) {
        return { ects: 'C–', traditional: 'удовлетворительно', description: 'Некоторые задания содержат ошибки' };
    } else if (score >= 67 && score <= 69) {
        return { ects: 'D+', traditional: 'удовлетворительно', description: 'Теоретическое содержание освоено частично' };
    } else if (score >= 63 && score <= 66) {
        return { ects: 'D', traditional: 'удовлетворительно', description: 'Пробелы не носят существенного характера' };
    } else if (score >= 60 && score <= 62) {
        return { ects: 'D–', traditional: 'удовлетворительно', description: 'Большинство учебных заданий выполнено' };
    } else if (score >= 50 && score <= 59) {
        return { ects: 'E', traditional: 'неудовлетворительно', description: 'Теоретическое содержание освоено частично, возможна пересдача' };
    } else if (score >= 25 && score <= 49) {
        return { ects: 'FX', traditional: 'неудовлетворительно', description: 'Требуется значительная доработка, возможна пересдача' };
    } else {
        return { ects: 'F', traditional: 'неудовлетворительно', description: 'Курс не освоен, пересдача без возможности повышения' };
    }
}

// Перевод из 5-балльной в 100-балльную (для обратной совместимости)
function convertTo100Scale(grade5) {
    const mapping = {
        5: 93,  // отлично → A (93-97)
        4: 75,  // хорошо → C (73-76)
        3: 60,  // удовлетворительно → D (60-66)
        2: 40   // неудовлетворительно → E (40-49)
    };
    return mapping[grade5] || grade5 * 20;
}

// Прогнозирование в 100-балльной шкале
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

// Получение описания уровня
function getLevelDescription(avgScore) {
    if (avgScore >= 90) return 'высокий';
    if (avgScore >= 75) return 'хороший';
    if (avgScore >= 60) return 'средний';
    if (avgScore >= 50) return 'низкий';
    return 'критический';
}

module.exports = { 
    getGradeInfo, 
    convertTo100Scale, 
    predictNextScore,
    getLevelDescription
};
