const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listReports, createAuditLog } = require('../db');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const reports = await listReports();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'report', outcome: 'succeeded' });
    res.json(reports);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
