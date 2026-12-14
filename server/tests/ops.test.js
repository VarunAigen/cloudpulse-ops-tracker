import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { createAuthenticatedUser } from './setup.js';

describe('Services, Incidents, Deployments & Dashboard API', () => {
  it('supports full service lifecycle and prevents cross-user access', async () => {
    const userA = await createAuthenticatedUser({ email: 'a@cloudpulse.dev' });
    const userB = await createAuthenticatedUser({ email: 'b@cloudpulse.dev' });

    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'payments-api',
        environment: 'production',
        ownerTeam: 'Checkout',
        healthStatus: 'healthy',
        uptimeTarget: 99.95,
      });

    expect(createRes.status).toBe(201);
    const serviceId = createRes.body.data.service._id;

    // Duplicate service + environment for same user returns 409
    const dupRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        name: 'payments-api',
        environment: 'production',
        ownerTeam: 'Checkout',
      });
    expect(dupRes.status).toBe(409);

    // User B cannot view User A's service
    const crossRead = await request(app)
      .get(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(crossRead.status).toBe(404);

    // Invalid Mongo ObjectId returns 400
    const badId = await request(app)
      .get('/api/services/not-a-valid-id')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(badId.status).toBe(400);
  });

  it('manages incident status transitions, timeline notes, and filtering', async () => {
    const { token } = await createAuthenticatedUser();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'edge-proxy',
        environment: 'production',
        ownerTeam: 'Infra',
        healthStatus: 'degraded',
      });
    const serviceId = svcRes.body.data.service._id;

    const incRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        serviceId,
        title: 'TLS handshake timeouts in ap-south-1',
        description: 'Clients seeing intermittent 525 errors on edge nodes.',
        severity: 'critical',
        status: 'open',
      });

    expect(incRes.status).toBe(201);
    const incidentId = incRes.body.data.incident._id;
    expect(incRes.body.data.incident.timelineNotes).toHaveLength(1);

    // Add investigation note
    const noteRes = await request(app)
      .post(`/api/incidents/${incidentId}/notes`)
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Rolled back edge TLS config v42' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.incident.timelineNotes).toHaveLength(2);

    // Resolve incident and verify resolvedAt + system timeline note
    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'resolved' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();
    expect(resolveRes.body.data.incident.timelineNotes).toHaveLength(3);

    // Filter by severity & search
    const filterRes = await request(app)
      .get('/api/incidents?severity=critical&search=TLS')
      .set('Authorization', `Bearer ${token}`);
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.data.incidents).toHaveLength(1);
    expect(filterRes.body.data.pagination.total).toBe(1);
  });

  it('records deployments, aggregates dashboard summary, and cascades service deletion', async () => {
    const { token } = await createAuthenticatedUser();

    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'metrics-collector',
        environment: 'staging',
        ownerTeam: 'Observability',
        healthStatus: 'healthy',
      });
    const serviceId = svcRes.body.data.service._id;

    const depRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        serviceId,
        version: 'v1.2.0',
        commitSha: 'deadbeef',
        environment: 'staging',
        status: 'success',
      });
    expect(depRes.status).toBe(201);

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        serviceId,
        title: 'Buffer saturation on burst traffic',
        description: 'Ring buffer dropped 2% samples during load test.',
        severity: 'high',
        status: 'open',
      });

    const summaryRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.services.total).toBe(1);
    expect(summaryRes.body.data.services.healthy).toBe(1);
    expect(summaryRes.body.data.incidents.open).toBe(1);
    expect(summaryRes.body.data.recentDeployments).toHaveLength(1);

    // Cascade delete service removes linked incident and deployment
    const delRes = await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const incAfter = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${token}`);
    expect(incAfter.body.data.incidents).toHaveLength(0);

    const depAfter = await request(app)
      .get('/api/deployments')
      .set('Authorization', `Bearer ${token}`);
    expect(depAfter.body.data.deployments).toHaveLength(0);
  });
});
