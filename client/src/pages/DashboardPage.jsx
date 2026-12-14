import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/http.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/formatters.js';

export function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/dashboard/summary')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p style={{ color: 'var(--text-secondary)' }}>Loading overview...</p>;
  }

  if (error) {
    return (
      <div className="alert-error" role="alert">
        {error}
      </div>
    );
  }

  const { services, incidents, activeIncidents, recentDeployments } = summary;
  const activeIncidentCount =
    incidents.open + incidents.investigating + incidents.mitigated;
  const svcTotal = Math.max(1, services.total);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Service Health &amp; Triage</h1>
          <p className="page-subtitle">
            Summary across {services.total} tracked services and {incidents.total} logged incidents.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/services" className="btn btn-secondary">
            Services
          </Link>
          <Link to="/incidents" className="btn btn-primary">
            Incidents
          </Link>
        </div>
      </div>

      <section className="summary-strip" aria-label="Key metrics">
        <div className="summary-cell">
          <div className="stat-label">Services</div>
          <div className="stat-value">{services.total}</div>
          <div className="stat-meta">
            {services.healthy} healthy · {services.degraded} degraded · {services.down} down
          </div>
          {services.total > 0 && (
            <div className="health-bar" aria-label="Service health distribution">
              {services.healthy > 0 && (
                <div
                  className="health-seg-healthy"
                  style={{ width: `${(services.healthy / svcTotal) * 100}%` }}
                />
              )}
              {services.degraded > 0 && (
                <div
                  className="health-seg-degraded"
                  style={{ width: `${(services.degraded / svcTotal) * 100}%` }}
                />
              )}
              {services.down > 0 && (
                <div
                  className="health-seg-down"
                  style={{ width: `${(services.down / svcTotal) * 100}%` }}
                />
              )}
            </div>
          )}
        </div>

        <div className="summary-cell">
          <div className="stat-label">Active Incidents</div>
          <div className="stat-value">{activeIncidentCount}</div>
          <div className="stat-meta">
            {incidents.criticalActive} critical · {incidents.resolved} resolved
          </div>
        </div>

        <div className="summary-cell">
          <div className="stat-label">In Investigation</div>
          <div className="stat-value">{incidents.investigating}</div>
          <div className="stat-meta">
            {incidents.open} open · {incidents.mitigated} mitigated
          </div>
        </div>

        <div className="summary-cell">
          <div className="stat-label">Avg Resolution (MTTR)</div>
          <div className="stat-value">
            {incidents.avgResolutionMinutes === null
              ? '—'
              : `${incidents.avgResolutionMinutes}m`}
          </div>
          <div className="stat-meta">Resolved incident average</div>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="card">
          <h2 className="section-title">
            <span>Active Incidents</span>
            <Link to="/incidents" style={{ fontSize: '0.82rem', fontWeight: 500 }}>
              All incidents →
            </Link>
          </h2>
          {activeIncidents.length === 0 ? (
            <div className="empty-state">No open or active incidents.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Severity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeIncidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} style={{ fontWeight: 600 }}>
                          {inc.title}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {inc.serviceId?.name || 'Unknown'} · {formatDateTime(inc.createdAt)}
                        </div>
                      </td>
                      <td>
                        <StatusBadge value={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge value={inc.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">
            <span>Recent Deployments</span>
            <Link to="/deployments" style={{ fontSize: '0.82rem', fontWeight: 500 }}>
              Deploy log →
            </Link>
          </h2>
          {recentDeployments.length === 0 ? (
            <div className="empty-state">No deployments recorded.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Version</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentDeployments.map((dep) => (
                    <tr key={dep._id}>
                      <td>
                        {dep.serviceId?._id ? (
                          <Link
                            to={`/services/${dep.serviceId._id}`}
                            style={{ fontWeight: 600 }}
                          >
                            {dep.serviceId.name}
                          </Link>
                        ) : (
                          <span style={{ fontWeight: 600 }}>Unknown</span>
                        )}
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {dep.environment} · {formatDateTime(dep.deployedAt)}
                        </div>
                      </td>
                      <td className="mono">{dep.version}</td>
                      <td>
                        <StatusBadge value={dep.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
