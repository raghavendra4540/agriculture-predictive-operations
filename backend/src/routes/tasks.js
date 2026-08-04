const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listWorkflowQueues, createAuditLog } = require('../db');

const router = express.Router();

router.get('/assignments', authenticate, async (req, res, next) => {
  try {
    const tasks = await listWorkflowQueues();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'task-assignment', outcome: 'succeeded' });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
