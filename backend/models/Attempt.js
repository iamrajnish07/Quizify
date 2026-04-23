const mongoose = require('mongoose');

const AttemptSchema = new mongoose.Schema({
    quizId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Quiz',
        required: true
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    responses: [{
        questionId: {
            type: mongoose.Schema.ObjectId,
            ref: 'Question'
        },
        selectedAnswer: mongoose.Schema.Types.Mixed, // string, array, or number
        timeTaken: Number // in seconds (optional)
    }],
    startTime: {
        type: Date,
        default: Date.now
    },
    submitTime: Date,
    score: {
        type: Number,
        default: 0
    },
    totalMarks: {
        type: Number,
        default: 0
    },
    percentage: {
        type: Number,
        default: 0
    },
    passed: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['in-progress', 'submitted', 'auto-submitted'],
        default: 'in-progress'
    },
    violations: { // For anti-cheat
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Attempt', AttemptSchema);
