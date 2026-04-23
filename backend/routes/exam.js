const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const Feedback = require('../models/Feedback');
const { protect, authorize } = require('../middleware/auth');
const { calculateAttemptScore } = require('../utils/scoreCalculator');

// Exams are mainly for interns
router.use(protect);
router.use(authorize('intern'));

// @desc    Start an exam attempt
// @route   POST /api/exam/:quizId/start
router.post('/:quizId/start', async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.quizId).populate('questions', '-correctAnswer -marks'); // hide answers!
        if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
        
        // Check if attempt exists
        let attempt = await Attempt.findOne({ quizId: quiz._id, userId: req.user.id });
        if (attempt && attempt.status !== 'in-progress') {
            return res.status(400).json({ success: false, message: 'Exam already submitted' });
        }
        
        if (!attempt) {
            attempt = await Attempt.create({
                quizId: quiz._id,
                userId: req.user.id,
                startTime: Date.now()
            });
        }
        
        res.status(200).json({ 
            success: true, 
            data: { 
                attemptId: attempt._id,
                quiz: quiz // includes questions without correct answers
            } 
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Auto-save answers without submitting
// @route   PATCH /api/exam/attempt/:id/auto-save
router.patch('/attempt/:id/auto-save', async (req, res) => {
    try {
        const { responses, violations } = req.body;
        const attempt = await Attempt.findById(req.params.id);
        
        if (!attempt || attempt.status !== 'in-progress') {
             return res.status(400).json({ success: false, message: 'Invalid attempt or already submitted' });
        }
        
        attempt.responses = responses || attempt.responses;
        if (violations !== undefined) attempt.violations = violations;
        await attempt.save();
        
        res.status(200).json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Submit Exam completely
// @route   POST /api/exam/attempt/:id/submit
router.post('/attempt/:id/submit', async (req, res) => {
    try {
        const { responses, violations, status } = req.body;
        const attempt = await Attempt.findById(req.params.id);
        
        if (!attempt || attempt.status !== 'in-progress') {
             return res.status(400).json({ success: false, message: 'Invalid attempt or already submitted' });
        }

        const quiz = await Quiz.findById(attempt.quizId);
        const questions = await Question.find({ quizId: attempt.quizId }); // get full qs with answers

        const attemptResponses = responses || attempt.responses || [];
        
        // Calculate score
        const score = calculateAttemptScore(questions, attemptResponses);
        const percentage = (score / quiz.totalMarks) * 100;
        const passed = percentage >= quiz.passingPercentage;
        
        attempt.responses = attemptResponses;
        if (violations !== undefined) attempt.violations = violations;
        attempt.status = status || 'submitted';
        attempt.submitTime = Date.now();
        attempt.score = Math.max(0, score); // avoid negative total score
        attempt.totalMarks = quiz.totalMarks;
        attempt.percentage = percentage;
        attempt.passed = passed;
        
        await attempt.save();
        
        res.status(200).json({ success: true, data: { attemptId: attempt._id } });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get result data for scorecard
// @route   GET /api/exam/attempt/:id/result
router.get('/attempt/:id/result', async (req, res) => {
    try {
        const attempt = await Attempt.findById(req.params.id).populate('quizId', 'title description totalMarks passingPercentage duration');
        if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found' });
        
        // Security check: only own results or admin role
        if (attempt.userId.toString() !== req.user.id && req.user.role === 'intern') {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }
        
        res.status(200).json({ success: true, data: attempt });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
