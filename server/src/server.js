import app from './app.js';
import { connectDB } from './config/db.js';
import { assertRequiredEnv, env } from './config/env.js';

async function startServer() {
  assertRequiredEnv();
  await connectDB(env.mongoUri);
  console.log('Connected to MongoDB');

  app.listen(env.port, () => {
    console.log(`CloudPulse API listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
