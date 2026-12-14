import dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'test') {
  dotenv.config();
}

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest ? 'test-jwt-secret-for-vitest-only' : 'dev-fallback-secret-change-in-env'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

export function assertRequiredEnv() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI environment variable is required. Copy server/.env.example to server/.env.');
  }
  if (env.nodeEnv === 'production' && env.jwtSecret.startsWith('dev-fallback')) {
    throw new Error('JWT_SECRET must be set explicitly in production.');
  }
}
