const express = require('express');
const cors = require('cors');
const { requireAuth, requireRole } = require('./middleware/auth');
const { connectDB } = require('./config/db');
const teacherController = require('./controllers/teacherController');
const authController = require('./controllers/authController');
const dashboardController = require('./controllers/dashboardController');
const contentController = require('./controllers/contentController');
const eventController = require('./controllers/eventController');

const app = express();

app.use(
  cors({
    origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json());

// Ensure a (cached) DB connection on every request: required for Vercel serverless.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch {
    res.status(503).json({ error: 'Database unavailable. Please try again shortly.' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'AdaptEdu API' });
});

app.get('/', (req, res) => {
  res.send('AdaptEdu backend API is running successfully!');
});


// Auth routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/me', requireAuth, authController.me);

// Dashboard & layout control routes
app.get('/api/dashboard', requireAuth, dashboardController.getDashboard);
app.patch('/api/dashboard/lock', requireAuth, dashboardController.toggleLock);
app.post('/api/dashboard/undo', requireAuth, dashboardController.undoLayout);
app.post('/api/dashboard/reset', requireAuth, dashboardController.resetLayout);
app.post('/api/dashboard/banner/dismiss', requireAuth, dashboardController.dismissBanner);
app.post('/api/dashboard/recap/dismiss', requireAuth, dashboardController.dismissRecap);
app.patch('/api/dashboard/preferences', requireAuth, dashboardController.updatePreferences);

// Content & quiz routes
app.get('/api/topics', requireAuth, contentController.getTopics);
app.get('/api/topics/:topicId', requireAuth, contentController.getTopicDetail);
app.get('/api/quizzes/:topicId', requireAuth, contentController.getQuiz);
app.post('/api/quizzes/:topicId/submit', requireAuth, contentController.submitQuiz);

// Event logging & anonymised CSV export
app.post('/api/events', requireAuth, eventController.logEvent);
app.get('/api/export/events.csv', requireAuth, requireRole('teacher'), eventController.exportEventsCsv);
app.get('/api/export/quizzes.csv', requireAuth, requireRole('teacher'), eventController.exportQuizzesCsv
);

// Teacher view
app.get('/api/teacher/overview', requireAuth, requireRole('teacher'), teacherController.getOverview);

module.exports = app;
