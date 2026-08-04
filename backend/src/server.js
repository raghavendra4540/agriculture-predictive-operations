const http = require('http');
const { app } = require('./app');
const { initializeDatabase } = require('./db');
const { PORT } = require('./config/env');

async function start() {
  await initializeDatabase();
  const server = http.createServer(app);
  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
