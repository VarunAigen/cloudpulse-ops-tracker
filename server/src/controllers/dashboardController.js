import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';

export async function getDashboardSummary(req, res) {
  const userId = req.user._id;

  const [services, incidents, recentDeployments] = await Promise.all([
    Service.find({ userId }),
    Incident.find({ userId })
      .populate('serviceId', 'name environment')
      .sort({ createdAt: -1 }),
    Deployment.find({ userId })
      .populate('serviceId', 'name environment')
      .sort({ deployedAt: -1 })
      .limit(5),
  ]);

  const serviceStats = {
    total: services.length,
    healthy: 0,
    degraded: 0,
    down: 0,
  };
  for (const service of services) {
    serviceStats[service.healthStatus] += 1;
  }

  const incidentStats = {
    total: incidents.length,
    open: 0,
    investigating: 0,
    mitigated: 0,
    resolved: 0,
    criticalActive: 0,
    avgResolutionMinutes: null,
  };

  let resolvedDurationMs = 0;
  let resolvedWithDuration = 0;

  for (const incident of incidents) {
    incidentStats[incident.status] += 1;
    if (incident.severity === 'critical' && incident.status !== 'resolved') {
      incidentStats.criticalActive += 1;
    }
    if (incident.status === 'resolved' && incident.resolvedAt) {
      const duration = new Date(incident.resolvedAt) - new Date(incident.createdAt);
      if (duration >= 0) {
        resolvedDurationMs += duration;
        resolvedWithDuration += 1;
      }
    }
  }

  if (resolvedWithDuration > 0) {
    incidentStats.avgResolutionMinutes = Math.round(
      resolvedDurationMs / resolvedWithDuration / 60000
    );
  }

  const activeIncidents = incidents
    .filter((inc) => inc.status !== 'resolved')
    .slice(0, 5);

  res.json({
    success: true,
    data: {
      services: serviceStats,
      incidents: incidentStats,
      activeIncidents,
      recentDeployments,
    },
  });
}
