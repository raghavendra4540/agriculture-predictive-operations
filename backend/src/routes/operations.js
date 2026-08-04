const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listWorkflowQueues, createTask, createAuditLog } = require('../db');

const router = express.Router();

router.get('/queues', authenticate, async (req, res, next) => {
  try {
    const queues = await listWorkflowQueues();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'workflow-queue', outcome: 'succeeded' });
    res.json(queues);
  } catch (error) {
    next(error);
  }
});

router.post('/queues', authenticate, async (req, res, next) => {
  try {
    const task = await createTask({ organizationId: req.user.organizationId, ...req.body });
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'create', entity: 'workflow-task', outcome: 'succeeded' });
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
