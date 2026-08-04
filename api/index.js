const { app } = require('../backend/src/app');
const { initializeDatabase } = require('../backend/src/db');

let initPromise;

module.exports = async (req, res) => {
  if (!initPromise) {
    initPromise = initializeDatabase();
  }
  await initPromise;
  return app(req, res);
};
