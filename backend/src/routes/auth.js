const express = require('express');
const bcrypt = require('bcryptjs');
const { authenticate } = require('../middleware/auth');
const { createUser, loginUser, findUserByEmail, findUserById, createAuditLog } = require('../db');

const DEFAULT_ORGANIZATION_ID = '00000000-0000-4000-8000-000000000001';

const router = express.Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Sign in a user
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const result = await loginUser(email.trim().toLowerCase(), password);
    if (!result) {
      await createAuditLog({ organizationId: DEFAULT_ORGANIZATION_ID, actorName: email || 'unknown', action: 'login', entity: 'auth', outcome: 'failed' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    await createAuditLog({ organizationId: result.user.organizationId, actorName: result.user.name, action: 'login', entity: 'auth', outcome: 'succeeded' });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role = 'Field Staff' } = req.body;
    if (![name, email, password].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'A user with that email already exists' });
    }
    const user = await createUser({ name: name.trim(), email: normalizedEmail, password, role, organizationId: DEFAULT_ORGANIZATION_ID });
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
