const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('intern'));

// @desc    Submit Feedback (Post-exam)
// @route   POST /api/feedback
router.post('/', async (req, res) => {
    try {
        const { attemptId, overallRating, contentQuality, difficultyLevel, fairness, suggestions } = req.body;
        
        const attempt = await Attempt.findById(attemptId);
        if(!attempt) {
            return res.status(404).json({ success: false, message: 'Attempt not found' });
        }

        const existingFeedback = await Feedback.findOne({ attemptId });
        if(existingFeedback) {
            return res.status(400).json({ success: false, message: 'Feedback already submitted for this exam' });
        }

        const feedback = await Feedback.create({
            attemptId,
            quizId: attempt.quizId,
            userId: req.user.id,
            overallRating,
            contentQuality,
            difficultyLevel,
            fairness,
            suggestions
        });

        res.status(201).json({ success: true, data: feedback });
    } catch (err) {
         res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
