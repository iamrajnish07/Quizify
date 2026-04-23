exports.calculateAttemptScore = (questions, responses) => {
    let score = 0;
    
    const responseMap = {};
    responses.forEach(r => {
        responseMap[r.questionId.toString()] = r.selectedAnswer;
    });

    questions.forEach(q => {
        const studentAnswer = responseMap[q._id.toString()];
        if (!studentAnswer) return; // Unanswered

        if (q.type === 'mcq') {
            if (studentAnswer.toString().toUpperCase() === q.correctAnswer.toString().toUpperCase()) {
                score += q.marks;
            } else {
                score -= q.negativeMarks || 0;
            }
        } 
        else if (q.type === 'msq') {
            // Correct answer might be "A,C"
            const correctSet = q.correctAnswer.split(',').map(s => s.trim().toUpperCase()).sort().join(',');
            
            // studentAnswer could be an array ['A', 'C'] if sent that way from frontend
            let studentSet = '';
            if (Array.isArray(studentAnswer)) {
                studentSet = studentAnswer.map(s => s.toUpperCase()).sort().join(',');
            } else if (typeof studentAnswer === 'string') {
                studentSet = studentAnswer.split(',').map(s=>s.trim().toUpperCase()).sort().join(',');
            }

            if (correctSet === studentSet) {
                score += q.marks;
            } else {
                score -= q.negativeMarks || 0;
            }
        } 
        else if (q.type === 'nat') {
            const stuAns = parseFloat(studentAnswer);
            // Handle range if correctly defined e.g., "40-44" inside q.correctAnswer
            if (q.correctAnswer.includes('-')) {
                const [min, max] = q.correctAnswer.split('-').map(Number);
                if (stuAns >= min && stuAns <= max) {
                    score += q.marks;
                } else {
                     score -= q.negativeMarks || 0;
                }
            } else {
                const exact = parseFloat(q.correctAnswer);
                if (stuAns === exact) {
                    score += q.marks;
                } else {
                     score -= q.negativeMarks || 0;
                }
            }
        }
    });

    return score;
};
