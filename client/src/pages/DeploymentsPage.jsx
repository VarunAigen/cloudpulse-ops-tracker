import { AlertTriangle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, buildQueryString } from '../api/http.js';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/formatters.js';

export function DeploymentsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({ serviceId: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    serviceId: '',
    version: '',
    commitSha: '',
    environment: 'production',
    status: 'success',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = buildQueryString(filters);
      const [depData, svcData] = await Promise.all([
        apiRequest(`/deployments${qs}`),
        apiRequest('/services'),
      ]);
      setDeployments(depData.deployments);
      setServices(svcData.services);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const prefillId = location.state?.prefillServiceId;
    if (prefillId && services.length > 0) {
      const matched = services.find((s) => s._id === prefillId);
      setForm({
        serviceId: prefillId,
        version: '',
        commitSha: '',
        environment: matched?.environment || 'production',
        status: 'success',
        notes: '',
      });
      setFormError('');
      setModalOpen(true);
    }
  }, [location.state, services]);

  function openCreateModal() {
    const firstSvc = services[0];
    setForm({
      serviceId: firstSvc?._id || '',
      version: '',
      commitSha: '',
      environment: firstSvc?.environment || 'production',
      status: 'success',
      notes: '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await apiRequest('/deployments', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkRollback(deployment) {
    try {
      await apiRequest(`/deployments/${deployment._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'rolled_back' }),
      });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  function handleFileIncidentFromDeployment(dep) {
    const svcId = dep.serviceId?._id || dep.serviceId;
    const svcName = dep.serviceId?.name || 'service';
    navigate('/incidents', {
      state: {
        prefillServiceId: svcId,
        prefillTitle: `${svcName} issue after ${dep.version} (${dep.status.replace('_', ' ')})`,
        prefillDescription:
          dep.notes ||
          `Triggered from ${dep.environment} deployment ${dep.version}${dep.commitSha ? ` (${dep.commitSha})` : ''}.`,
        prefillSeverity: dep.status === 'failed' ? 'high' : 'medium',
      },
    });
  }

  async function handleDelete(deploymentId) {
    if (!window.confirm('Delete this deployment record?')) return;
    try {
      await apiRequest(`/deployments/${deploymentId}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Deployments</h1>
          <p className="page-subtitle">
            Release history, commit SHAs, rollbacks, and follow-up incident links.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
          disabled={services.length === 0}
        >
          <Plus size={15} />
          <span>Log Deployment</span>
        </button>
      </div>

      <div className="toolbar">
        <select
          className="select"
          aria-label="Filter by service"
          value={filters.serviceId}
          onChange={(e) => setFilters({ ...filters, serviceId: e.target.value })}
        >
          <option value="">All services</option>
          {services.map((svc) => (
            <option key={svc._id} value={svc._id}>
              {svc.name} ({svc.environment})
            </option>
          ))}
        </select>
        <select
          className="select"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="rolled_back">Rolled Back</option>
        </select>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <p style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Loading deployments...</p>
        ) : deployments.length === 0 ? (
          <div className="empty-state">
            {services.length === 0
              ? 'Register a service first before logging deployments.'
              : 'No deployments recorded yet.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Version</th>
                  <th>Commit</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Deployed At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((dep) => (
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
                        <span style={{ fontWeight: 600 }}>—</span>
                      )}
                      {dep.notes && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {dep.notes}
                        </div>
                      )}
                    </td>
                    <td className="mono">{dep.version}</td>
                    <td className="mono">{dep.commitSha || '—'}</td>
                    <td>
                      <StatusBadge value={dep.environment} />
                    </td>
                    <td>
                      <StatusBadge value={dep.status} />
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      {formatDateTime(dep.deployedAt)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {dep.status !== 'rolled_back' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleMarkRollback(dep)}
                            title="Mark as rolled back"
                          >
                            <RotateCcw size={13} />
                            <span>Rollback</span>
                          </button>
                        )}
                        {dep.status !== 'success' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleFileIncidentFromDeployment(dep)}
                            title="Create an incident linked to this deployment"
                          >
                            <AlertTriangle size={13} />
                            <span>File Incident</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(dep._id)}
                          aria-label={`Delete deployment ${dep.version}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <Modal title="Log Deployment" onClose={() => setModalOpen(false)}>
          {formError && (
            <div className="alert-error" role="alert">
              {formError}
            </div>
          )}
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="field">
              <label htmlFor="dep-service">Service</label>
              <select
                id="dep-service"
                className="select"
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                required
              >
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="dep-version">Version Tag</label>
                <input
                  id="dep-version"
                  className="input"
                  value={form.version}
                  onChange={(e) => setForm({ ...form, version: e.target.value })}
                  placeholder="v1.4.0"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="dep-sha">Commit SHA (hex, optional)</label>
                <input
                  id="dep-sha"
                  className="input"
                  value={form.commitSha}
                  onChange={(e) => setForm({ ...form, commitSha: e.target.value })}
                  placeholder="a1b2c3d"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="dep-env">Environment</label>
                <select
                  id="dep-env"
                  className="select"
                  value={form.environment}
                  onChange={(e) => setForm({ ...form, environment: e.target.value })}
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="development">Development</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="dep-status">Outcome</label>
                <select
                  id="dep-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="success">Success</option>
                  <option value="failed">Failed</option>
                  <option value="rolled_back">Rolled Back</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="dep-notes">Release Notes</label>
              <textarea
                id="dep-notes"
                rows={3}
                className="textarea"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Config change or PR summary..."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Logging...' : 'Save Deployment'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
