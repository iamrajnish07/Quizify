const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const path = require('path');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser & session
app.use(cookieParser());
app.use(session({
    secret: process.env.JWT_SECRET || 'secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set to true if using https
}));

// Enable CORS
app.use(cors());

// Static Folder
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Mount routers
app.use('/api/auth', require('./routes/auth'));
app.use('/api/superadmin', require('./routes/superadmin'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/user', require('./routes/user'));
app.use('/api/exam', require('./routes/exam'));
app.use('/api/feedback', require('./routes/feedback'));

// Home/Landing page route
app.get('/', (req, res) => res.render('landing'));

// Auth Portals
app.get('/login/intern', (req, res) => res.render('login-intern'));
app.get('/login/admin', (req, res) => res.render('login-admin-generic', {
    title: 'Administrator Login', colorClass: 'text-emerald-400', 
    expectedRole: 'admin', redirectUrl: '/dashboard/admin',
    defaultEmail: 'admin@quizify.com', defaultPass: 'admin123', bgClass: 'bg-emerald-600 hover:bg-emerald-500'
}));
app.get('/login/superadmin', (req, res) => res.render('login-admin-generic', {
    title: 'System Commander', colorClass: 'text-purple-400', 
    expectedRole: 'superadmin', redirectUrl: '/dashboard/superadmin',
    defaultEmail: 'superadmin@quizify.com', defaultPass: 'superadmin123', bgClass: 'bg-purple-600 hover:bg-purple-500'
}));
app.get('/login/forgot-password', (req, res) => res.render('forgot-password'));
app.get('/login/reset-password', (req, res) => res.render('reset-password'));

// Dashboards (These will load standard templates, JS inside will fetch data based on JWT)
app.get('/dashboard/superadmin', (req, res) => res.render('superadmin-dashboard'));
app.get('/dashboard/admin', (req, res) => res.render('admin-dashboard'));
app.get('/dashboard/intern', (req, res) => res.render('student-dashboard'));

// Exam Interface
app.get('/exam', (req, res) => res.render('exam-interface'));
app.get('/feedback', (req, res) => res.render('post-exam-feedback'));
app.get('/scorecard', (req, res) => res.render('result-scorecard'));

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.log(`Error: ${err.message}`);
    // Close server & exit process
    server.close(() => process.exit(1));
});
