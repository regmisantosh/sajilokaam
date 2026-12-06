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

// Trust proxy headers when deployed behind a reverse proxy (for accurate req.ip)
app.set('trust proxy', 1);

// Middleware: allow configured origins in production, permissive in local dev
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins
      ? {
          origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error('Not allowed by CORS'));
          },
        }
      : undefined
  )
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for legacy local uploads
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
  if (err.name === 'MulterError' || err.message?.includes('Only images')) {
    return res.status(400).json({ message: err.message });
  }
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: err.message });
  }
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Something went wrong'
      : err.message || 'Something went wrong';
  return res.status(500).json({ message });
});

// Periodically refund escrow for tasks whose deadline has passed
const EXPIRY_SWEEP_INTERVAL = 5 * 60 * 1000; // 5 minutes
const startExpirySweep = () => {
  const run = () =>
    sweepExpiredTasks().catch((err) => console.error('Expiry sweep failed:', err.message));
  run(); // run once after DB is connected
  setInterval(run, EXPIRY_SWEEP_INTERVAL);
};

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`SajiloKaam server running on port ${PORT}`);
    startExpirySweep();
  });
});
