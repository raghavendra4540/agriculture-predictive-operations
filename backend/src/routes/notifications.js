const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listNotifications, markNotificationRead, createAuditLog } = require('../db');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const notifications = await listNotifications();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'notification', outcome: 'succeeded' });
    res.json(notifications);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    const notification = await markNotificationRead(req.params.id);
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'update', entity: 'notification', outcome: 'succeeded' });
    res.json(notification);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
