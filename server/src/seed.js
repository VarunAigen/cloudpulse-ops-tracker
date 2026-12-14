import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { assertRequiredEnv, env } from './config/env.js';
import { Deployment } from './models/Deployment.js';
import { Incident } from './models/Incident.js';
import { Service } from './models/Service.js';
import { User } from './models/User.js';

async function seed() {
  assertRequiredEnv();
  await connectDB(env.mongoUri);

  const demoEmail = 'demo@cloudpulse.dev';
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    const passwordHash = await bcrypt.hash('DemoPass123!', 10);
    user = await User.create({
      name: 'Varun S',
      email: demoEmail,
      passwordHash,
      role: 'lead',
    });
  }

  await Promise.all([
    Service.deleteMany({ userId: user._id }),
    Incident.deleteMany({ userId: user._id }),
    Deployment.deleteMany({ userId: user._id }),
  ]);

  const services = await Service.insertMany([
    {
      userId: user._id,
      name: 'checkout-api',
      environment: 'production',
      ownerTeam: 'Orders',
      repoUrl: 'https://github.com/example/checkout-api',
      healthStatus: 'healthy',
      uptimeTarget: 99.95,
      description: 'Cart validation, tax calculation, and payment intent creation.',
    },
    {
      userId: user._id,
      name: 'webhook-dispatcher',
      environment: 'production',
      ownerTeam: 'Integrations',
      repoUrl: 'https://github.com/example/webhook-dispatcher',
      healthStatus: 'degraded',
      uptimeTarget: 99.9,
      description: 'Outbound merchant webhook delivery with exponential backoff.',
    },
    {
      userId: user._id,
      name: 'search-indexer',
      environment: 'staging',
      ownerTeam: 'Catalog',
      repoUrl: 'https://github.com/example/search-indexer',
      healthStatus: 'healthy',
      uptimeTarget: 99.5,
      description: 'Consumes catalog updates and syncs search documents.',
    },
    {
      userId: user._id,
      name: 'media-resizer',
      environment: 'production',
      ownerTeam: 'Assets',
      healthStatus: 'healthy',
      uptimeTarget: 99.9,
      description: 'On-demand product thumbnail resize and WebP conversion.',
    },
  ]);

  const [checkoutSvc, webhookSvc, searchSvc, mediaSvc] = services;

  await Deployment.insertMany([
    {
      userId: user._id,
      serviceId: checkoutSvc._id,
      version: 'v3.4.2',
      commitSha: '9d21a4b',
      environment: 'production',
      status: 'success',
      notes: 'Added idempotency key check on retryable payment confirmations.',
      deployedAt: new Date(Date.now() - 1000 * 60 * 110),
    },
    {
      userId: user._id,
      serviceId: webhookSvc._id,
      version: 'v1.12.0',
      commitSha: 'e73f019',
      environment: 'production',
      status: 'failed',
      notes: 'Connection pool exhausted under burst retry load.',
      deployedAt: new Date(Date.now() - 1000 * 60 * 48),
    },
    {
      userId: user._id,
      serviceId: searchSvc._id,
      version: 'v2.1.0-rc2',
      commitSha: '44c8b12',
      environment: 'staging',
      status: 'success',
      notes: 'Updated bulk batch size from 250 to 500.',
      deployedAt: new Date(Date.now() - 1000 * 60 * 22),
    },
    {
      userId: user._id,
      serviceId: mediaSvc._id,
      version: 'v1.5.1',
      commitSha: '71a90cc',
      environment: 'production',
      status: 'rolled_back',
      notes: 'Reverted libvips concurrency bump due to high CPU throttling.',
      deployedAt: new Date(Date.now() - 1000 * 60 * 240),
    },
  ]);

  const now = Date.now();
  await Incident.insertMany([
    {
      userId: user._id,
      serviceId: webhookSvc._id,
      title: 'Webhook delivery queue backlog after v1.12.0 deploy',
      description:
        'Pending webhook deliveries exceeded 2,000 jobs after HTTP keep-alive socket exhaustion.',
      severity: 'high',
      status: 'investigating',
      timelineNotes: [
        {
          message: 'Queue lag alert fired; p95 delivery time jumped from 420ms to 14s.',
          authorName: user.name,
          createdAt: new Date(now - 1000 * 60 * 42),
        },
        {
          message: 'Draining dead-letter retries and capping outbound socket pool to 64.',
          authorName: user.name,
          createdAt: new Date(now - 1000 * 60 * 18),
        },
      ],
    },
    {
      userId: user._id,
      serviceId: mediaSvc._id,
      title: 'CPU throttling on media-resizer pods',
      description: 'Thumbnail latency spiked during catalog import.',
      severity: 'medium',
      status: 'resolved',
      resolvedAt: new Date(now - 1000 * 60 * 195),
      createdAt: new Date(now - 1000 * 60 * 235),
      timelineNotes: [
        {
          message: 'Rolled back v1.5.1 to v1.5.0.',
          authorName: user.name,
          createdAt: new Date(now - 1000 * 60 * 210),
        },
        {
          message: 'CPU utilization returned below 35%; p99 latency normal.',
          authorName: user.name,
          createdAt: new Date(now - 1000 * 60 * 195),
        },
      ],
    },
  ]);

  console.log('Seeded demo user: demo@cloudpulse.dev / DemoPass123!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
