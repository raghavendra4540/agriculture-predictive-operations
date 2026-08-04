const express = require('express');
const { authenticate, requireRoles } = require('../middleware/auth');
const { listForecasts, createAuditLog, reviewForecast } = require('../db');
const { getDashboardSummary } = require('../db');
const { generateOperationalInsight } = require('../services/gemini');

const router = express.Router();

router.get('/predictions', authenticate, async (req, res, next) => {
  try {
    const predictions = await listForecasts();
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'read', entity: 'forecast', outcome: 'succeeded' });
    res.json(predictions);
  } catch (error) {
    next(error);
  }
});

router.post('/generate', authenticate, requireRoles('Operations Admin', 'Manager', 'Analyst'), async (req, res, next) => {
  try {
    const [summary, forecasts] = await Promise.all([getDashboardSummary(), listForecasts()]);
    const insight = await generateOperationalInsight({ summary: summary.summary, forecasts });
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: 'generate', entity: 'gemini-operational-insight', outcome: 'succeeded' });
    res.status(201).json({ insight });
  } catch (error) {
    next(error);
  }
});

router.post('/predictions/:id/review', authenticate, requireRoles('Operations Admin', 'Manager', 'Analyst'), async (req, res, next) => {
  try {
    const { decision, reason, modelVersion } = req.body;
    if (!['approved', 'rejected', 'overridden'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be approved, rejected, or overridden' });
    }
    if (['rejected', 'overridden'].includes(decision) && (!reason || !String(reason).trim())) {
      return res.status(400).json({ error: 'A reason is required when rejecting or overriding an AI recommendation' });
    }
    const review = await reviewForecast({
      organizationId: req.user.organizationId,
      forecastId: req.params.id,
      decision,
      reason: reason?.trim(),
      reviewerName: req.user.email,
      modelVersion
    });
    await createAuditLog({ organizationId: req.user.organizationId, actorName: req.user.email, action: decision, entity: `forecast:${req.params.id}`, outcome: 'succeeded' });
    res.status(201).json({ review });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
