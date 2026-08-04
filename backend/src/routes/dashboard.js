const express = require('express');
const { authenticate, requireRoles } = require('../middleware/auth');
const { getDashboardSummary, createAuditLog } = require('../db');

const router = express.Router();

router.get('/summary', authenticate, async (req, res, next) => {
  try {
    const summary = await getDashboardSummary();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'dashboard', outcome: 'succeeded' });
    res.json(summary);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
