const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
    attemptId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Attempt',
        required: true
    },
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
    overallRating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    contentQuality: {
        type: Number,
        min: 1,
        max: 5
    },
    difficultyLevel: {
        type: Number,
        min: 1,
        max: 5
    },
    fairness: {
        type: String, // 'Yes', 'No', 'Neutral'
    },
    suggestions: {
        type: String,
        maxlength: 1000
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Feedback', FeedbackSchema);
