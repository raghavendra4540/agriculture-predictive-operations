const express = require('express');
const { authenticate, requireRoles } = require('../middleware/auth');
const { listAuditLogs, createAuditLog } = require('../db');

const router = express.Router();

router.get('/', authenticate, requireRoles('Operations Admin', 'Manager'), async (req, res, next) => {
  try {
    const logs = await listAuditLogs();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'audit-log', outcome: 'succeeded' });
    res.json(logs);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
