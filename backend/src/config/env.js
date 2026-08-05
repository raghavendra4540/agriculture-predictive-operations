require('dotenv').config();

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  ALLOW_ANY_LOGIN: process.env.ALLOW_ANY_LOGIN === 'true',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
  APP_NAME: process.env.APP_NAME || 'Agriculture Predictive Operations'
};
