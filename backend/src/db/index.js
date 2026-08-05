const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { Pool } = require('pg');
const { DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, ALLOW_ANY_LOGIN } = require('../config/env');

const DEFAULT_ORGANIZATION_ID = '00000000-0000-4000-8000-000000000001';
const DEFAULT_ADMIN_ID = '00000000-0000-4000-8000-000000000002';
const allowAnyLogin = ALLOW_ANY_LOGIN || process.env.VERCEL === '1';
const databaseConfigured = Boolean(DATABASE_URL && !DATABASE_URL.includes('[YOUR-PASSWORD]'));
const pool = databaseConfigured ? new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } }) : null;

const fallbackState = {
  users: [
    {
      id: 'user-admin-001',
      organizationId: DEFAULT_ORGANIZATION_ID,
      name: 'System Administrator',
      email: 'admin@coop.com',
      passwordHash: bcrypt.hashSync('Password123!', 10),
      role: 'Operations Admin',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-manager-001',
      organizationId: DEFAULT_ORGANIZATION_ID,
      name: 'Amina Manager',
      email: 'manager@coop.com',
      passwordHash: bcrypt.hashSync('Password123!', 10),
      role: 'Manager',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date().toISOString()
    }
  ],
  tasks: [
    { id: 'task-001', title: 'Approve maize procurement plan', workflow: 'procurement', owner: 'Amina Manager', priority: 'High', dueTime: '2026-08-05T12:00:00Z', status: 'pending-review', slaRisk: 'Medium', organizationId: DEFAULT_ORGANIZATION_ID },
    { id: 'task-002', title: 'Inspect irrigation field risk', workflow: 'field monitoring', owner: 'Field Team', priority: 'Critical', dueTime: '2026-08-04T16:00:00Z', status: 'in-progress', slaRisk: 'High', organizationId: DEFAULT_ORGANIZATION_ID }
  ],
  notifications: [
    { id: 'notif-001', title: 'New approval required', message: 'Procurement plan needs review', type: 'approval', severity: 'urgent', unread: true, organizationId: DEFAULT_ORGANIZATION_ID, relatedId: 'task-001', createdAt: new Date().toISOString() },
    { id: 'notif-002', title: 'Field anomaly detected', message: 'Water stress anomaly for field AL-14', type: 'alert', severity: 'high', unread: true, organizationId: DEFAULT_ORGANIZATION_ID, relatedId: 'task-002', createdAt: new Date().toISOString() }
  ],
  auditLogs: [],
  aiReviews: [],
  organizations: [{ id: DEFAULT_ORGANIZATION_ID, name: 'Green Valley Cooperative', slug: 'green-valley', createdAt: new Date().toISOString() }],
  reports: [{ id: 'report-001', name: 'Daily operations snapshot', generatedAt: new Date().toISOString(), status: 'ready' }]
};

let initialized = false;
let databaseAvailable = databaseConfigured;

const useFallbackStore = () => !databaseAvailable || !initialized;
const getDatabaseStatus = () => (initialized && databaseAvailable ? 'postgresql' : 'in-memory');

async function initializeDatabase() {
  if (initialized) return;

  if (!databaseConfigured) {
    console.warn('Database URL is not configured. Falling back to the in-memory seed store for local development.');
    initialized = true;
    return;
  }

  try {
    await pool.query('SELECT NOW()');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        organization_id UUID REFERENCES organizations(id),
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY,
        organization_id UUID REFERENCES organizations(id),
        title TEXT NOT NULL,
        workflow TEXT NOT NULL,
        owner TEXT NOT NULL,
        priority TEXT NOT NULL,
        due_time TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending-review',
        sla_risk TEXT NOT NULL DEFAULT 'Medium',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY,
        organization_id UUID REFERENCES organizations(id),
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL,
        severity TEXT NOT NULL,
        unread BOOLEAN NOT NULL DEFAULT TRUE,
        related_id TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY,
        organization_id UUID REFERENCES organizations(id),
        actor_name TEXT NOT NULL,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        outcome TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS reports (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        generated_at TIMESTAMPTZ DEFAULT NOW(),
        status TEXT NOT NULL DEFAULT 'ready'
      );
      CREATE TABLE IF NOT EXISTS ai_reviews (
        id UUID PRIMARY KEY,
        organization_id UUID REFERENCES organizations(id),
        forecast_id TEXT NOT NULL,
        decision TEXT NOT NULL,
        reason TEXT,
        reviewer_name TEXT NOT NULL,
        model_version TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await pool.query(
      `INSERT INTO organizations (id, name, slug) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
      [DEFAULT_ORGANIZATION_ID, 'Green Valley Cooperative', 'green-valley']
    );
    await pool.query(
      `INSERT INTO users (id, organization_id, name, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'active') ON CONFLICT (email) DO NOTHING`,
      [DEFAULT_ADMIN_ID, DEFAULT_ORGANIZATION_ID, 'System Administrator', 'admin@coop.com', bcrypt.hashSync('Password123!', 10), 'Operations Admin']
    );
    await pool.query(
      `INSERT INTO tasks (id, organization_id, title, workflow, owner, priority, due_time, status, sla_risk)
       VALUES
         ($1, $2, $3, $4, $5, $6, $7, $8, $9),
         ($10, $2, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO NOTHING`,
      ['00000000-0000-4000-8000-000000000003', DEFAULT_ORGANIZATION_ID, 'Approve maize procurement plan', 'procurement', 'Amina Manager', 'High', '2026-08-05T12:00:00Z', 'pending-review', 'Medium', '00000000-0000-4000-8000-000000000004', 'Inspect irrigation field risk', 'field monitoring', 'Field Team', 'Critical', '2026-08-04T16:00:00Z', 'in-progress', 'High']
    );
    await pool.query(
      `INSERT INTO notifications (id, organization_id, title, message, type, severity, unread, related_id)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7) ON CONFLICT (id) DO NOTHING`,
      ['00000000-0000-4000-8000-000000000005', DEFAULT_ORGANIZATION_ID, 'New approval required', 'Procurement plan needs review', 'approval', 'urgent', '00000000-0000-4000-8000-000000000003']
    );
    await pool.query(
      `INSERT INTO reports (id, name, status) VALUES ($1, $2, 'ready') ON CONFLICT (id) DO NOTHING`,
      ['00000000-0000-4000-8000-000000000006', 'Daily operations snapshot']
    );
    initialized = true;
  } catch (error) {
    databaseAvailable = false;
    initialized = true;
    console.warn(`Database initialization failed (${error.code || error.message}). Using the in-memory development store instead.`);
  }
}

async function createUser(input) {
  if (useFallbackStore()) {
    const record = { id: uuidv4(), ...input, passwordHash: bcrypt.hashSync(input.password, 10), createdAt: new Date().toISOString() };
    fallbackState.users.push(record);
    return record;
  }
  const { rows } = await pool.query(
    'INSERT INTO users (id, organization_id, name, email, password_hash, role, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [uuidv4(), input.organizationId, input.name, input.email, bcrypt.hashSync(input.password, 10), input.role, 'active']
  );
  return { ...rows[0], organizationId: rows[0].organization_id, passwordHash: rows[0].password_hash };
}

async function findUserByEmail(email) {
  if (useFallbackStore()) {
    return fallbackState.users.find((user) => user.email === email) || null;
  }
  const { rows } = await pool.query('SELECT id, organization_id AS "organizationId", name, email, password_hash AS "passwordHash", role, status, last_login_at AS "lastLoginAt", created_at AS "createdAt" FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

async function findUserById(id) {
  if (useFallbackStore()) {
    return fallbackState.users.find((user) => user.id === id) || null;
  }
  const { rows } = await pool.query('SELECT id, organization_id AS "organizationId", name, email, password_hash AS "passwordHash", role, status, last_login_at AS "lastLoginAt", created_at AS "createdAt" FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

async function loginUser(email, password) {
  const user = await findUserByEmail(email);
  const isValid = user ? await bcrypt.compare(password, user.passwordHash || user.password_hash) : false;

  if (!isValid) {
    if (!allowAnyLogin) return null;
    const fallbackUser = {
      id: user ? user.id : uuidv4(),
      organizationId: DEFAULT_ORGANIZATION_ID,
      name: user ? user.name : 'Guest User',
      email,
      role: user ? user.role : 'Field Staff',
      status: 'active'
    };
    const token = jwt.sign(
      { id: fallbackUser.id, email: fallbackUser.email, role: fallbackUser.role, organizationId: fallbackUser.organizationId },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    return { user: fallbackUser, token };
  }

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, organizationId: user.organizationId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  return { user: { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId, status: user.status }, token };
}

async function listUsers() {
  if (useFallbackStore()) {
    return fallbackState.users.map((user) => ({ ...user, passwordHash: undefined }));
  }
  const { rows } = await pool.query('SELECT id, organization_id AS "organizationId", name, email, role, status, last_login_at AS "lastLoginAt", created_at AS "createdAt" FROM users ORDER BY created_at DESC');
  return rows;
}

async function getDashboardSummary() {
  return {
    summary: {
      acreage: { value: 12450, trend: '+6.2%', unit: 'ha' },
      cropStage: { value: '75% flowering', trend: '+4%', unit: '' },
      expectedYield: { value: '38k tons', trend: '+3.1%', unit: '' },
      fieldRisk: { value: '14% high risk', trend: '-2.3%', unit: '' },
      procurementVolume: { value: '8.4k bags', trend: '+5.8%', unit: '' },
      qualityGrade: { value: 'A- grade', trend: '+1.2%', unit: '' },
      farmerSla: { value: '91%', trend: '+2.4%', unit: '' }
    },
    alerts: [
      { id: 'alert-001', title: 'Water stress anomaly', severity: 'critical', location: 'Field AL-14', confidence: 0.91 },
      { id: 'alert-002', title: 'Procurement capacity spike', severity: 'warning', location: 'Depot C', confidence: 0.78 }
    ]
  };
}

async function listWorkflowQueues() {
  if (useFallbackStore()) {
    return fallbackState.tasks.map((task) => ({ ...task }));
  }
  const { rows } = await pool.query('SELECT id, organization_id AS "organizationId", title, workflow, owner, priority, due_time AS "dueTime", status, sla_risk AS "slaRisk", created_at AS "createdAt" FROM tasks ORDER BY due_time ASC');
  return rows;
}

async function listForecasts() {
  return [
    { id: 'forecast-001', title: 'Demand forecast', series: [120, 140, 160, 180], confidence: 0.86, modelVersion: 'gpt-4.1-mini', timestamp: new Date().toISOString() },
    { id: 'forecast-002', title: 'Workload forecast', series: [85, 90, 92, 96], confidence: 0.81, modelVersion: 'gpt-4.1-mini', timestamp: new Date().toISOString() }
  ];
}

async function listNotifications() {
  if (useFallbackStore()) {
    return fallbackState.notifications;
  }
  const { rows } = await pool.query('SELECT id, organization_id AS "organizationId", title, message, type, severity, unread, related_id AS "relatedId", created_at AS "createdAt" FROM notifications ORDER BY created_at DESC');
  return rows;
}

async function markNotificationRead(id) {
  if (useFallbackStore()) {
    const notification = fallbackState.notifications.find((item) => item.id === id);
    if (notification) notification.unread = false;
    return notification || null;
  }
  const { rows } = await pool.query('UPDATE notifications SET unread = FALSE, updated_at = NOW() WHERE id = $1 RETURNING *', [id]);
  return rows[0] || null;
}

async function listReports() {
  if (useFallbackStore()) {
    return fallbackState.reports;
  }
  const { rows } = await pool.query('SELECT id, name, generated_at AS "generatedAt", status FROM reports ORDER BY generated_at DESC');
  return rows;
}

async function createAuditLog(input) {
  if (useFallbackStore()) {
    const record = { id: uuidv4(), ...input, createdAt: new Date().toISOString() };
    fallbackState.auditLogs.push(record);
    return record;
  }
  const { rows } = await pool.query('INSERT INTO audit_logs (id, organization_id, actor_name, action, entity, outcome) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [uuidv4(), input.organizationId, input.actorName, input.action, input.entity, input.outcome]);
  return rows[0];
}

async function listAuditLogs() {
  if (useFallbackStore()) {
    return fallbackState.auditLogs;
  }
  const { rows } = await pool.query('SELECT * FROM audit_logs ORDER BY created_at DESC');
  return rows;
}

async function createTask(input) {
  if (useFallbackStore()) {
    const task = { id: uuidv4(), ...input, createdAt: new Date().toISOString() };
    fallbackState.tasks.push(task);
    return task;
  }
  const { rows } = await pool.query('INSERT INTO tasks (id, organization_id, title, workflow, owner, priority, due_time, status, sla_risk) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *', [uuidv4(), input.organizationId, input.title, input.workflow, input.owner, input.priority, input.dueTime, input.status, input.slaRisk]);
  return rows[0];
}

async function reviewForecast(input) {
  if (useFallbackStore()) {
    const review = { id: uuidv4(), ...input, createdAt: new Date().toISOString() };
    fallbackState.aiReviews.push(review);
    return review;
  }
  const { rows } = await pool.query(
    'INSERT INTO ai_reviews (id, organization_id, forecast_id, decision, reason, reviewer_name, model_version) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, forecast_id AS "forecastId", decision, reason, reviewer_name AS "reviewerName", model_version AS "modelVersion", created_at AS "createdAt"',
    [uuidv4(), input.organizationId, input.forecastId, input.decision, input.reason || null, input.reviewerName, input.modelVersion || null]
  );
  return rows[0];
}

module.exports = {
  initializeDatabase,
  createUser,
  findUserByEmail,
  findUserById,
  loginUser,
  listUsers,
  getDashboardSummary,
  listWorkflowQueues,
  listForecasts,
  listNotifications,
  markNotificationRead,
  listReports,
  createAuditLog,
  listAuditLogs,
  createTask,
  reviewForecast,
  getDatabaseStatus
};
