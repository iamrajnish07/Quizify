const mongoose = require('mongoose');

const QuizSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a quiz title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Please add a description'],
        maxlength: [500, 'Description cannot be more than 500 characters']
    },
    duration: {
        type: Number,
        required: [true, 'Please add duration in minutes']
    },
    totalMarks: {
        type: Number,
        default: 0
    },
    passingPercentage: {
        type: Number,
        default: 50 // Added passing percentage
    },
    createdBy: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    questions: [{
        type: mongoose.Schema.ObjectId,
        ref: 'Question'
    }],
    assignedBatches: [{
        type: String
    }],
    startTime: Date,
    endTime: Date,
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Quiz', QuizSchema);
