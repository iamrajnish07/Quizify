const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
    quizId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Quiz',
        required: true
    },
    questionText: {
        type: String,
        required: [true, 'Please add the question text']
    },
    type: {
        type: String,
        enum: ['mcq', 'msq', 'nat'], // Multiple Choice, Multiple Select, Numerical Answer Type
        required: true
    },
    // For MCQ & MSQ
    options: [{
        label: String, // 'A', 'B', 'C', 'D'
        text: String
    }],
    // The correct answer:
    // MCQ: "A"
    // MSQ: "A,C"
    // NAT: "42" or "40-44" (for range)
    correctAnswer: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    marks: {
        type: Number,
        default: 1
    },
    negativeMarks: {
        type: Number,
        default: 0
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Question', QuestionSchema);
