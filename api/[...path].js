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
  return app(req, res);
};
