const mongoose = require('mongoose');

const AssignmentSchema = new mongoose.Schema({
    quizId: {
        type: mongoose.Schema.ObjectId,
        ref: 'Quiz',
        required: true
    },
    // We can assign to a batch string OR specific users
    assignedBatch: {
        type: String,
    },
    assignedUsers: [{
        type: mongoose.Schema.ObjectId,
        ref: 'User'
    }],
    assignedBy: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Assignment', AssignmentSchema);
