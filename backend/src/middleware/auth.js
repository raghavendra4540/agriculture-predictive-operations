const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const { findUserById } = require('../db');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication token is required' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRoles(...roles) {
  return async (req, res, next) => {
    const user = await findUserById(req.user?.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    if (!roles.includes(user.role)) {
      return res.status(403).json({ error: 'You do not have access to this resource' });
    }
    req.userRole = user.role;
    next();
  };
}

module.exports = { authenticate, requireRoles };
