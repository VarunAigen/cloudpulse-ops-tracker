import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, buildQueryString } from '../api/http.js';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage } from '../utils/formatters.js';

const EMPTY_FORM = {
  name: '',
  environment: 'production',
  ownerTeam: '',
  repoUrl: '',
  healthStatus: 'healthy',
  uptimeTarget: '99.9',
  description: '',
};

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({ search: '', environment: '', healthStatus: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = buildQueryString(filters);
      const data = await apiRequest(`/services${qs}`);
      setServices(data.services);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  function openCreate() {
    setEditingService(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(service) {
    setEditingService(service);
    setForm({
      name: service.name,
      environment: service.environment,
      ownerTeam: service.ownerTeam,
      repoUrl: service.repoUrl || '',
      healthStatus: service.healthStatus,
      uptimeTarget: String(service.uptimeTarget),
      description: service.description || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        uptimeTarget: Number(form.uptimeTarget),
      };
      if (editingService) {
        await apiRequest(`/services/${editingService._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(service) {
    if (
      !window.confirm(
        `Delete service "${service.name}" (${service.environment}) and its linked incidents/deployments?`
      )
    ) {
      return;
    }
    try {
      await apiRequest(`/services/${service._id}`, { method: 'DELETE' });
      await loadServices();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Services</h1>
          <p className="page-subtitle">
            Service inventory, ownership, SLA targets, and current status.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} />
          <span>Register Service</span>
        </button>
      </div>

      <div className="toolbar">
        <input
          type="search"
          className="input"
          placeholder="Search service or team..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          style={{ minWidth: '210px' }}
        />
        <select
          className="select"
          aria-label="Filter by environment"
          value={filters.environment}
          onChange={(e) => setFilters({ ...filters, environment: e.target.value })}
        >
          <option value="">All environments</option>
          <option value="production">Production</option>
          <option value="staging">Staging</option>
          <option value="development">Development</option>
        </select>
        <select
          className="select"
          aria-label="Filter by health status"
          value={filters.healthStatus}
          onChange={(e) => setFilters({ ...filters, healthStatus: e.target.value })}
        >
          <option value="">All health states</option>
          <option value="healthy">Healthy</option>
          <option value="degraded">Degraded</option>
          <option value="down">Down</option>
        </select>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <p style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Loading services...</p>
        ) : services.length === 0 ? (
          <div className="empty-state">
            No services match your filters. Register a service to start tracking.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Environment</th>
                  <th>Owner</th>
                  <th>Health</th>
                  <th>SLA</th>
                  <th>Open Incidents</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((svc) => (
                  <tr key={svc._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Link to={`/services/${svc._id}`} style={{ fontWeight: 600 }}>
                          {svc.name}
                        </Link>
                        {svc.repoUrl && (
                          <a
                            href={svc.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open repository"
                            aria-label={`Open ${svc.name} repository`}
                            style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                      {svc.description && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {svc.description}
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge value={svc.environment} />
                    </td>
                    <td>{svc.ownerTeam}</td>
                    <td>
                      <StatusBadge value={svc.healthStatus} />
                    </td>
                    <td className="mono">{svc.uptimeTarget}%</td>
                    <td className="mono">{svc.openIncidentCount ?? 0}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(svc)}
                          aria-label={`Edit ${svc.name}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(svc)}
                          aria-label={`Delete ${svc.name}`}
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
        <Modal
          title={editingService ? `Edit ${editingService.name}` : 'Register Service'}
          onClose={() => setModalOpen(false)}
        >
          {formError && (
            <div className="alert-error" role="alert">
              {formError}
            </div>
          )}
          <form className="form-grid" onSubmit={handleSave}>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="svc-name">Service Name</label>
                <input
                  id="svc-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="checkout-api"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="svc-team">Owner Team</label>
                <input
                  id="svc-team"
                  className="input"
                  value={form.ownerTeam}
                  onChange={(e) => setForm({ ...form, ownerTeam: e.target.value })}
                  placeholder="Payments"
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="svc-env">Environment</label>
                <select
                  id="svc-env"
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
                <label htmlFor="svc-health">Health Status</label>
                <select
                  id="svc-health"
                  className="select"
                  value={form.healthStatus}
                  onChange={(e) => setForm({ ...form, healthStatus: e.target.value })}
                >
                  <option value="healthy">Healthy</option>
                  <option value="degraded">Degraded</option>
                  <option value="down">Down</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="svc-sla">Uptime Target (%)</label>
                <input
                  id="svc-sla"
                  type="number"
                  step="0.01"
                  min="50"
                  max="100"
                  className="input"
                  value={form.uptimeTarget}
                  onChange={(e) => setForm({ ...form, uptimeTarget: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="svc-repo">Repository URL (optional)</label>
                <input
                  id="svc-repo"
                  type="url"
                  className="input"
                  value={form.repoUrl}
                  onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
                  placeholder="https://github.com/org/repo"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="svc-desc">Description</label>
              <textarea
                id="svc-desc"
                rows={3}
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Primary responsibilities and dependencies."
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
                {saving ? 'Saving...' : editingService ? 'Save Changes' : 'Create Service'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
