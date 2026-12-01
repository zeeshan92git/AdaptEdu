// Vercel serverless entry: every /api/* request is handled by the Express app.
require('dotenv').config();
module.exports = require('../src/app');
