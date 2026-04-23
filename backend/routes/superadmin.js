const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Attempt = require('../models/Attempt');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('superadmin'));

// @desc    Get platform stats
// @route   GET /api/superadmin/stats
router.get('/stats', async (req, res) => {
    try {
        const adminCount = await User.countDocuments({ role: 'admin' });
        const internCount = await User.countDocuments({ role: 'intern' });
        const quizCount = await Quiz.countDocuments();
        const attemptCount = await Attempt.countDocuments({ status: { $in: ['submitted', 'auto-submitted'] } });

        res.status(200).json({
            success: true,
            data: { adminCount, internCount, quizCount, attemptCount }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get all admins
// @route   GET /api/superadmin/admins
router.get('/admins', async (req, res) => {
    try {
        const admins = await User.find({ role: 'admin' }).select('-password');
        res.status(200).json({ success: true, data: admins });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Create admin
// @route   POST /api/superadmin/admins
router.post('/admins', async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        const user = await User.create({
            name, email, password, phone, role: 'admin', createdBy: req.user.id
        });
        res.status(201).json({ success: true, data: user });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Update admin
// @route   PUT /api/superadmin/admins/:id
router.put('/admins/:id', async (req, res) => {
    try {
        // Can only update certain fields
        const { name, phone, isActive } = req.body; 
        const user = await User.findByIdAndUpdate(req.params.id, { name, phone, isActive }, { new: true, runValidators: true });
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Delete admin
// @route   DELETE /api/superadmin/admins/:id
router.delete('/admins/:id', async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Get system activity (e.g. recently created admins/interns)
// @route   GET /api/superadmin/activity
router.get('/activity', async (req, res) => {
    try {
        const recentUsers = await User.find().sort({ createdAt: -1 }).limit(10).populate('createdBy', 'name');
        res.status(200).json({ success: true, data: recentUsers });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
