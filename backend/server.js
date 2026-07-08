const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const walletRoutes = require('./routes/walletRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { sweepExpiredTasks } = require('./controllers/taskController');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'SajiloKaam API is running' });
});

// Serve the built frontend (Docker copies frontend/dist here as ./public).
// Guarded so local dev — which has no public/ — stays API-only.
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  // SPA fallback: any non-API, non-uploads path serves index.html.
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong' });
});

// Periodically refund escrow for tasks whose deadline has passed
const EXPIRY_SWEEP_INTERVAL = 5 * 60 * 1000; // 5 minutes
const startExpirySweep = () => {
  const run = () =>
    sweepExpiredTasks().catch((err) => console.error('Expiry sweep failed:', err.message));
  run(); // run once at startup
  setInterval(run, EXPIRY_SWEEP_INTERVAL);
};

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SajiloKaam server running on port ${PORT}`);
  startExpirySweep();
});
