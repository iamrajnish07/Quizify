const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { protect } = require('../middleware/auth');
const crypto = require('crypto');

// Utility to generate token
const sendTokenResponse = (user, statusCode, res) => {
    const payload = { id: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });

    const options = {
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        httpOnly: true
    };
    if (process.env.NODE_ENV === 'production') {
        options.secure = true;
    }

    res.status(statusCode).cookie('token', token, options).json({
        success: true,
        token,
        role: user.role
    });
};

// @desc    Login user
// @route   POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email }).select('+password');

        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: 'Invalid credentials or user deactivated' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        user.lastLogin = Date.now();
        await user.save({ validateBeforeSave: false });

        sendTokenResponse(user, 200, res);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
router.get('/me', protect, async (req, res) => {
    res.status(200).json({ success: true, data: req.user });
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
    // In a real app we would send an email here.
    // For demo, we just generate a token and print it or return it.
    try {
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            // Return 200 anyway to prevent user enumeration
            return res.status(200).json({ success: true, message: 'If email exists, reset link sent' });
        }

        const resetToken = crypto.randomBytes(20).toString('hex');
        user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 mins

        await user.save({ validateBeforeSave: false });

        // Simulate email
        console.log(`Password reset token for ${user.email}: ${resetToken}`);
        
        res.status(200).json({ success: true, message: 'Reset token generated (check server console)', resetToken }); // In real app, don't send resetToken in response
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
router.post('/reset-password/:token', async (req, res) => {
    try {
        const resetPasswordToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid token' });
        }

        user.password = req.body.password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();

        sendTokenResponse(user, 200, res);
    } catch (err) {
         res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Logout / clear cookie
// @route   GET /api/auth/logout
router.get('/logout', (req, res) => {
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true
    });
    res.status(200).json({ success: true, data: {} });
});

module.exports = router;
