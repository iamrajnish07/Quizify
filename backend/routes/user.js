const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Quiz = require('../models/Quiz');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// @desc    Get current user profile
router.get('/profile', async (req, res) => {
    res.status(200).json({ success: true, data: req.user });
});

// @desc    Get assignments for the current user
router.get('/assignments', authorize('intern'), async (req, res) => {
    try {
        const batch = req.user.batch;
        // Find quizzes assigned to this user's batch
        const assignments = await Assignment.find({ assignedBatch: batch });
        const quizIds = assignments.map(a => a.quizId);
        
        const quizzes = await Quiz.find({ _id: { $in: quizIds }, isActive: true }).select('-questions');
        
        // Check for attempts to categorize into Upcoming/Attempted
        const attempts = await Attempt.find({ userId: req.user.id });
        const attemptQuizIds = attempts.map(a => a.quizId.toString());

        const upcoming = [];
        const completed = [];
        
        quizzes.forEach(q => {
            if (attemptQuizIds.includes(q._id.toString())) {
                const atmpt = attempts.find(a => a.quizId.toString() === q._id.toString());
                completed.push({ quiz: q, attempt: atmpt });
            } else {
                upcoming.push(q);
            }
        });

        res.status(200).json({ success: true, data: { upcoming, completed } });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get basic attempted results
router.get('/results', authorize('intern'), async (req, res) => {
    try {
        const attempts = await Attempt.find({ userId: req.user.id, status: { $in: ['submitted', 'auto-submitted'] } })
            .populate('quizId', 'title description totalMarks passingPercentage duration');
            
        res.status(200).json({ success: true, data: attempts });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
