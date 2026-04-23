const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const Feedback = require('../models/Feedback');
const Assignment = require('../models/Assignment');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parseStudentsExcel, parseQuestionsExcel } = require('../utils/parseExcel');

// Admin only routes
router.use(protect);
router.use(authorize('admin', 'superadmin'));

// Multer setup for Excel uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = path.join(__dirname, '../uploads/');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, `upload-${Date.now()}${path.extname(file.originalname)}`);
    }
});
const upload = multer({ storage: storage });

// @desc    Get admin stats
router.get('/stats', async (req, res) => {
    try {
        const internCount = await User.countDocuments({ role: 'intern', createdBy: req.user.id });
        const quizCount = await Quiz.countDocuments({ createdBy: req.user.id });
        
        // Find quizzes created by this admin
        const quizzes = await Quiz.find({ createdBy: req.user.id }).select('_id');
        const quizIds = quizzes.map(q => q._id);
        const attemptCount = await Attempt.countDocuments({ quizId: { $in: quizIds }, status: { $in: ['submitted', 'auto-submitted'] } });

        res.status(200).json({
            success: true,
            data: { internCount, quizCount, attemptCount }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get all interns
router.get('/interns', async (req, res) => {
    try {
        const interns = await User.find({ role: 'intern', createdBy: req.user.id }).select('-password');
        res.status(200).json({ success: true, data: interns });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Create intern
router.post('/interns', async (req, res) => {
    try {
        const { name, email, password, phone, employeeId, batch } = req.body;
        const user = await User.create({
            name, email, password: password || `${name.split(' ')[0]}@1234`, phone, employeeId, batch, role: 'intern', createdBy: req.user.id
        });
        res.status(201).json({ success: true, data: user });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Bulk upload interns
router.post('/interns/bulk-upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: 'Please upload a file' });
        
        const studentsData = parseStudentsExcel(req.file.path);
        
        // Map data to user schema format
        const usersToInsert = studentsData.map(s => ({
            ...s,
            password: `${s.name.split(' ')[0]}@1234`, // simple default password
            role: 'intern',
            createdBy: req.user.id
        }));

        const docs = await User.insertMany(usersToInsert, { ordered: false });
        // Clean up file
        fs.unlinkSync(req.file.path);
        
        res.status(201).json({ success: true, count: docs.length, data: docs });
    } catch (err) {
        if (req.file) fs.unlinkSync(req.file.path);
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Get all quizzes
router.get('/quizzes', async (req, res) => {
    try {
        const quizzes = await Quiz.find({ createdBy: req.user.id }).populate('questions');
        res.status(200).json({ success: true, data: quizzes });
    } catch (err) { /* */ }
});

// @desc    Create quiz
router.post('/quizzes', async (req, res) => {
    try {
        req.body.createdBy = req.user.id;
        const quiz = await Quiz.create(req.body);
        res.status(201).json({ success: true, data: quiz });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Upload questions to quiz
router.post('/quizzes/:id/upload-questions', upload.single('file'), async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
        if (!req.file) return res.status(400).json({ success: false, message: 'Upload file missing' });

        const qsData = parseQuestionsExcel(req.file.path);
        const questionsToInsert = qsData.map(q => ({
            ...q,
            quizId: quiz._id
        }));

        const inserted = await Question.insertMany(questionsToInsert);
        const questionIds = inserted.map(q => q._id);
        
        // Calculate total marks added
        const marksAdded = inserted.reduce((acc, curr) => acc + curr.marks, 0);

        quiz.questions.push(...questionIds);
        quiz.totalMarks += marksAdded;
        await quiz.save();
        
        fs.unlinkSync(req.file.path);
        res.status(201).json({ success: true, data: quiz, count: inserted.length });
    } catch (err) {
        if (req.file) fs.unlinkSync(req.file.path);
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Assign quiz to batch
router.post('/quizzes/:id/assign', async (req, res) => {
    try {
        const { batch } = req.body;
        const assignment = await Assignment.create({
            quizId: req.params.id,
            assignedBatch: batch,
            assignedBy: req.user.id
        });
        
        // Update quiz model assigned array
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz.assignedBatches.includes(batch)) {
            quiz.assignedBatches.push(batch);
            await quiz.save();
        }

        res.status(200).json({ success: true, data: assignment });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// @desc    Get results for a quiz
router.get('/results/:quizId', async (req, res) => {
    try {
        const attempts = await Attempt.find({ quizId: req.params.quizId, status: { $in: ['submitted', 'auto-submitted'] } })
            .populate('userId', 'name email batch employeeId')
            .sort('-score'); // descending
        
        // Add rank
        const results = attempts.map((a, i) => ({ ...a._doc, rank: i + 1 }));
        res.status(200).json({ success: true, data: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// @desc    Get feedback for quiz
router.get('/feedback/:quizId', async (req, res) => {
    try {
        const feedback = await Feedback.find({ quizId: req.params.quizId }).populate('userId', 'name email');
        res.status(200).json({ success: true, data: feedback });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
