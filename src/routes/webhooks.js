const express = require('express');
const router = express.Router();
const crypto = require('crypto');

const webhookLog = [];

router.post('/github', (req, res) => {
  const event = req.headers['x-github-event'] || 'unknown';
  const payload = req.body;
  const log = {
    id: webhookLog.length + 1,
    event,
    repo: payload?.repository?.name || 'unknown',
    sender: payload?.sender?.login || 'unknown',
    receivedAt: new Date().toISOString(),
    action: payload?.action || null,
  };
  webhookLog.push(log);
  console.log(`[Webhook] GitHub ${event} from ${log.repo}`);
  res.json({ message: 'Webhook received', id: log.id });
});

router.post('/slack', (req, res) => {
  const { type, challenge } = req.body;
  if (type === 'url_verification') return res.json({ challenge });
  webhookLog.push({ type: 'slack', event: req.body?.event?.type, receivedAt: new Date().toISOString() });
  res.json({ ok: true });
});

router.get('/logs', (req, res) => {
  res.json({ total: webhookLog.length, logs: webhookLog.slice(-50) });
});

module.exports = router;
