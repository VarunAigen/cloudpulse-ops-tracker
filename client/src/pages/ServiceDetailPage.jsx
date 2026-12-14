import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/http.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/formatters.js';

export function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingHealth, setUpdatingHealth] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest(`/services/${id}`);
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleHealthChange(nextStatus) {
    setUpdatingHealth(true);
    setError('');
    try {
      const updated = await apiRequest(`/services/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ healthStatus: nextStatus }),
      });
      setData((prev) => (prev ? { ...prev, service: updated.service } : prev));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUpdatingHealth(false);
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--text-secondary)' }}>Loading service details...</p>;
  }

  if (error && !data) {
    return (
      <div>
        <Link to="/services" className="breadcrumb">
          <ArrowLeft size={14} /> Back to Services
        </Link>
        <div className="alert-error" role="alert">
          {error}
        </div>
      </div>
    );
  }

  const { service, incidents, deployments } = data;

  return (
    <div>
      <Link to="/services" className="breadcrumb">
        <ArrowLeft size={14} /> Services
      </Link>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">{service.name}</h1>
            <StatusBadge value={service.environment} />
            <StatusBadge value={service.healthStatus} />
          </div>
          {service.description && (
            <p className="page-subtitle">{service.description}</p>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              navigate('/deployments', {
                state: { prefillServiceId: service._id },
              })
            }
          >
            Log Deployment
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigate('/incidents', {
                state: { prefillServiceId: service._id },
              })
            }
          >
            Report Incident
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Service Metadata</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Set health:</span>
            {['healthy', 'degraded', 'down'].map((status) => (
              <button
                key={status}
                type="button"
                className={`btn btn-sm ${
                  service.healthStatus === status ? 'btn-primary' : 'btn-secondary'
                }`}
                disabled={updatingHealth || service.healthStatus === status}
                onClick={() => handleHealthChange(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="meta-grid">
          <div>
            <div className="stat-label">Owner Team</div>
            <div style={{ fontWeight: 600 }}>{service.ownerTeam}</div>
          </div>
          <div>
            <div className="stat-label">SLA Target</div>
            <div className="mono" style={{ fontWeight: 600 }}>{service.uptimeTarget}%</div>
          </div>
          <div>
            <div className="stat-label">Repository</div>
            <div>
              {service.repoUrl ? (
                <a
                  href={service.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <span>Source repo</span>
                  <ExternalLink size={13} />
                </a>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>Not linked</span>
              )}
            </div>
          </div>
          <div>
            <div className="stat-label">Last Updated</div>
            <div>{formatDateTime(service.updatedAt)}</div>
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        <section className="card">
          <h2 className="section-title">Recent Incidents ({incidents.length})</h2>
          {incidents.length === 0 ? (
            <div className="empty-state">No incidents recorded for this service.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Severity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} style={{ fontWeight: 600 }}>
                          {inc.title}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(inc.createdAt)}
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
          <h2 className="section-title">Recent Deployments ({deployments.length})</h2>
          {deployments.length === 0 ? (
            <div className="empty-state">No deployments logged for this service.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Commit</th>
                    <th>Status</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {deployments.map((dep) => (
                    <tr key={dep._id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{dep.version}</td>
                      <td className="mono">{dep.commitSha || '—'}</td>
                      <td>
                        <StatusBadge value={dep.status} />
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(dep.deployedAt)}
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
