const express = require('express');
const router = express.Router();
const { logger, withReq } = require('../utility/logger');

const MAX_EVENTS_PER_REQUEST = 50;
const VALID_EVENT_TYPES = new Set(['error', 'pageView', 'action', 'performance']);

router.post('/', (req, res) => {
  const { events } = req.body;

  if (!Array.isArray(events) || events.length === 0) {
    return res.status(400).json({ error: 'events must be a non-empty array' });
  }

  if (events.length > MAX_EVENTS_PER_REQUEST) {
    return res.status(400).json({ error: `Too many events (max ${MAX_EVENTS_PER_REQUEST})` });
  }

  let accepted = 0;

  for (const event of events) {
    if (!event || !VALID_EVENT_TYPES.has(event.type) || !event.name) {
      continue;
    }

    const meta = {
      telemetryType: event.type,
      eventName: event.name,
      clientTimestamp: event.timestamp,
      ...withReq(req, event.properties || {}),
    };

    switch (event.type) {
      case 'error':
        logger.error(`[client] ${event.name}`, meta);
        break;
      case 'pageView':
        logger.info(`[client:pageView] ${event.name}`, meta);
        break;
      case 'action':
        logger.info(`[client:action] ${event.name}`, meta);
        break;
      case 'performance':
        logger.info(`[client:perf] ${event.name}`, meta);
        break;
    }
    accepted++;
  }

  logger.info('Telemetry batch received', withReq(req, { accepted, total: events.length }));
  res.status(200).json({ accepted });
});

module.exports = router;
