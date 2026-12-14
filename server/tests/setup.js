import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import app from '../src/app.js';

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

export async function createAuthenticatedUser(overrides = {}) {
  const payload = {
    name: 'Test Engineer',
    email: `engineer-${Date.now()}-${Math.random().toString(16).slice(2)}@cloudpulse.dev`,
    password: 'Password123!',
    ...overrides,
  };

  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
}
