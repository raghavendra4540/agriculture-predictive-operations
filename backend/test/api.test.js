const test = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('../src/app');
const { createServer } = require('node:http');

test('health endpoint returns ok', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  server.close();
});

test('login succeeds for seeded admin user', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@coop.com', password: 'Password123!' })
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.ok(body.token);
  server.close();
});

test('authenticated operational endpoints return data', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@coop.com', password: 'Password123!' })
  });
  const { token } = await loginResponse.json();
  const headers = { Authorization: `Bearer ${token}` };
  const responses = await Promise.all([
    fetch(`${baseUrl}/api/dashboard/summary`, { headers }),
    fetch(`${baseUrl}/api/operations/queues`, { headers }),
    fetch(`${baseUrl}/api/forecasting/predictions`, { headers }),
    fetch(`${baseUrl}/api/notifications`, { headers }),
    fetch(`${baseUrl}/api/reports`, { headers })
  ]);
  for (const response of responses) assert.equal(response.status, 200);
  assert.ok((await responses[1].json()).length > 0);
  server.close();
});

test('AI review requires a reason for a material override and audits a valid review', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@coop.com', password: 'Password123!' })
  });
  const { token } = await loginResponse.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  const rejected = await fetch(`${baseUrl}/api/forecasting/predictions/forecast-001/review`, {
    method: 'POST', headers, body: JSON.stringify({ decision: 'overridden' })
  });
  assert.equal(rejected.status, 400);
  const accepted = await fetch(`${baseUrl}/api/forecasting/predictions/forecast-001/review`, {
    method: 'POST', headers, body: JSON.stringify({ decision: 'overridden', reason: 'Field inspection confirms a water-stress exception.' })
  });
  assert.equal(accepted.status, 201);
  server.close();
});

test('Gemini generation is protected and reports an unavailable configuration safely', { skip: Boolean(process.env.GEMINI_API_KEY) }, async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@coop.com', password: 'Password123!' })
  });
  const { token } = await loginResponse.json();
  const response = await fetch(`${baseUrl}/api/forecasting/generate`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /Gemini is not configured/);
  server.close();
});
