const express = require('express');
const { authenticate, requireRoles } = require('../middleware/auth');
const { listUsers, createAuditLog } = require('../db');

const router = express.Router();

router.get('/users', authenticate, requireRoles('Operations Admin', 'Manager'), async (req, res, next) => {
  try {
    const users = await listUsers();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'user', outcome: 'succeeded' });
    res.json(users);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
