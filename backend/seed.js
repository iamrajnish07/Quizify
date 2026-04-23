const mongoose = require('mongoose');
const dotenv = require('dotenv');
const ObjectIds = mongoose.Types.ObjectId;

// Load env variables
dotenv.config();

// Load models
const User = require('./models/User');
const Quiz = require('./models/Quiz');
const Question = require('./models/Question');
const Assignment = require('./models/Assignment');
const Attempt = require('./models/Attempt');
const Feedback = require('./models/Feedback');

// Connect to DB
mongoose.connect(process.env.MONGO_URI);

const importData = async () => {
    try {
        console.log('Clearing database...');
        await User.deleteMany();
        await Quiz.deleteMany();
        await Question.deleteMany();
        await Assignment.deleteMany();
        await Attempt.deleteMany();
        await Feedback.deleteMany();

        console.log('Creating SuperAdmin...');
        const superadmin = await User.create({
            name: 'System Commander',
            email: process.env.SUPERADMIN_EMAIL || 'superadmin@quizify.com',
            password: process.env.SUPERADMIN_PASSWORD || 'superadmin123',
            role: 'superadmin',
            phone: '0000000000'
        });

        console.log('Creating Admin...');
        const admin = await User.create({
            name: 'Primary Admin',
            email: 'admin@quizify.com',
            password: 'admin123',
            role: 'admin',
            phone: '1111111111',
            createdBy: superadmin._id
        });

        console.log('Creating Intern...');
        const intern = await User.create({
            name: 'Test Intern',
            email: 'intern@quizify.com',
            password: 'intern123',
            role: 'intern',
            phone: '2222222222',
            employeeId: 'EMP999',
            batch: 'Batch X',
            createdBy: admin._id
        });

        console.log('Creating Quiz...');
        const quiz = await Quiz.create({
            title: 'Full Stack Web Dev Basics',
            description: 'A mock exam covering HTML, CSS, JS, and Node.',
            duration: 30, // 30 minutes
            totalMarks: 5,
            passingPercentage: 40,
            createdBy: admin._id,
            assignedBatches: ['Batch X']
        });

        console.log('Creating Questions...');
        const q1 = await Question.create({
            quizId: quiz._id,
            questionText: 'What does HTML stand for?',
            type: 'mcq',
            options: [
                { label: 'A', text: 'Hyper Text Markup Language' },
                { label: 'B', text: 'High Tech Modern Language' }
            ],
            correctAnswer: 'A',
            marks: 1
        });

        const q2 = await Question.create({
            quizId: quiz._id,
            questionText: 'Which are JavaScript frameworks?',
            type: 'msq',
            options: [
                { label: 'A', text: 'React' },
                { label: 'B', text: 'Django' },
                { label: 'C', text: 'Angular' },
                { label: 'D', text: 'Laravel' }
            ],
            correctAnswer: 'A,C', // Comma separated for MSQ
            marks: 2
        });

        const q3 = await Question.create({
            quizId: quiz._id,
            questionText: 'What port does HTTP use by default?',
            type: 'nat', // Numerical Answer Type
            correctAnswer: '80', 
            marks: 2
        });

        quiz.questions = [q1._id, q2._id, q3._id];
        await quiz.save();

        console.log('Creating Assignment...');
        await Assignment.create({
            quizId: quiz._id,
            assignedBatch: 'Batch X',
            assignedBy: admin._id
        });

        console.log('Data Imported successfully!');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

if (process.argv[2] === '-i' || process.argv.length === 2) {
    importData();
} else {
    console.log('Please pass "-i" to import data');
    process.exit();
}
