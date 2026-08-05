const { app } = require('../backend/src/app');
const { initializeDatabase } = require('../backend/src/db');

let initializePromise;

module.exports = async (req, res) => {
  if (!initializePromise) {
    initializePromise = initializeDatabase().catch((error) => {
      console.error('Database initialization failed:', error);
    });
  }
  await initializePromise;

  if (!req.url.startsWith('/api/')) {
    req.url = `/api${req.url}`;
  }

  return app(req, res);
};
