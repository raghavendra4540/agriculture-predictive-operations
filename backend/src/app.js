const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const { PORT } = require('./config/env');
const { getDatabaseStatus } = require('./db');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const operationsRoutes = require('./routes/operations');
const forecastingRoutes = require('./routes/forecasting');
const tasksRoutes = require('./routes/tasks');
const notificationsRoutes = require('./routes/notifications');
const reportsRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');
const auditRoutes = require('./routes/audit');

const app = express();

app.use(helmet());
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Agriculture Predictive Operations API',
      version: '1.0.0',
      description: 'Operational command center APIs for agricultural planning and monitoring.'
    }
  },
  apis: ['./src/routes/*.js']
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'agriculture-predictive-operations-backend', port: PORT, storage: getDatabaseStatus() }));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/operations', operationsRoutes);
app.use('/api/forecasting', forecastingRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/audit', auditRoutes);

const frontendBuildPath = path.resolve(__dirname, '../../frontend/build');
const frontendBuildExists = fs.existsSync(frontendBuildPath);

if (frontendBuildExists) {
  app.use(express.static(frontendBuildPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    details: err.details || []
  });
});

module.exports = { app };
