const serverless = require('serverless-http');
const { app } = require('../backend/src/app');
const { initializeDatabase } = require('../backend/src/db');

let handlerPromise;

module.exports = async (req, res) => {
  if (!handlerPromise) {
    handlerPromise = initializeDatabase().then(() => serverless(app));
  }
  const handler = await handlerPromise;
  return handler(req, res);
};
