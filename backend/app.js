const express = require('express');
const cors = require('cors');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const companyRoutes = require('./routes/companyRoutes');
const driveRoutes = require('./routes/driveRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');

function createApp(options = {}) {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  const sessionSecret = process.env.SESSION_SECRET || 'spms_dev_secret_change_in_production';
  const mongoUrl = options.mongoUrl || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/spms';

  if (isProd) {
    app.set('trust proxy', 1);
  }

  const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  const sessionConfig = {
    name: 'spms.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  };

  if (!options.useMemorySessionStore) {
    sessionConfig.store = MongoStore.create({
      mongoUrl,
      collectionName: 'sessions',
      ttl: 60 * 60 * 8,
    });
  }

  app.use(session(sessionConfig));

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'SPMS API is running',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/drives', driveRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reports', reportRoutes);

  // Malformed JSON handler
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON request payload.',
      });
    }
    return next(err);
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    });
  });

  // Global error handler (never leaks stack traces)
  app.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    const message = status >= 500 ? 'An unexpected server error occurred.' : err.message;
    res.status(status).json({
      success: false,
      message,
    });
  });

  return app;
}

module.exports = { createApp };
