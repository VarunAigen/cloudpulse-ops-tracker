import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiRequest, buildQueryString } from '../api/http.js';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/formatters.js';

export function IncidentsPage() {
  const location = useLocation();
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    severity: '',
    serviceId: '',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    serviceId: '',
    title: '',
    description: '',
    severity: 'high',
    status: 'open',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = buildQueryString({ ...filters, limit: 10 });
      const [incData, svcData] = await Promise.all([
        apiRequest(`/incidents${qs}`),
        apiRequest('/services'),
      ]);
      setIncidents(incData.incidents);
      setPagination(incData.pagination || { page: 1, totalPages: 1, total: incData.incidents.length });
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

  // Open pre-filled modal when navigated from a failed deployment or service detail page
  useEffect(() => {
    const state = location.state;
    if (state?.prefillServiceId && services.length > 0) {
      setCreateForm({
        serviceId: state.prefillServiceId,
        title: state.prefillTitle || '',
        description: state.prefillDescription || '',
        severity: state.prefillSeverity || 'high',
        status: 'open',
      });
      setFormError('');
      setCreateOpen(true);
    }
  }, [location.state, services.length]);

  function updateFilter(patch) {
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));
  }

  function openCreateModal() {
    setCreateForm({
      serviceId: services[0]?._id || '',
      title: '',
      description: '',
      severity: 'high',
      status: 'open',
    });
    setFormError('');
    setCreateOpen(true);
  }

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await apiRequest('/incidents', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(incidentId) {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await apiRequest(`/incidents/${incidentId}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">
            Track outages, transition lifecycle state, and document resolution notes.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
          disabled={services.length === 0}
          title={services.length === 0 ? 'Register a service first' : 'Report Incident'}
        >
          <Plus size={15} />
          <span>Report Incident</span>
        </button>
      </div>

      <div className="toolbar">
        <input
          type="search"
          className="input"
          placeholder="Search incidents..."
          value={filters.search}
          onChange={(e) => updateFilter({ search: e.target.value })}
          style={{ minWidth: '200px' }}
        />
        <select
          className="select"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => updateFilter({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="mitigated">Mitigated</option>
          <option value="resolved">Resolved</option>
        </select>
        <select
          className="select"
          aria-label="Filter by severity"
          value={filters.severity}
          onChange={(e) => updateFilter({ severity: e.target.value })}
        >
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          className="select"
          aria-label="Filter by service"
          value={filters.serviceId}
          onChange={(e) => updateFilter({ serviceId: e.target.value })}
        >
          <option value="">All services</option>
          {services.map((svc) => (
            <option key={svc._id} value={svc._id}>
              {svc.name} ({svc.environment})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <p style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Loading incidents...</p>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            {services.length === 0
              ? 'Register a service first before reporting incidents.'
              : 'No incidents found for the selected filters.'}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Service</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} style={{ fontWeight: 600 }}>
                          {inc.title}
                        </Link>
                      </td>
                      <td>
                        {inc.serviceId?._id ? (
                          <Link to={`/services/${inc.serviceId._id}`}>
                            {inc.serviceId.name}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <StatusBadge value={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge value={inc.status} />
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {formatDateTime(inc.updatedAt)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <Link
                            to={`/incidents/${inc._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(inc._id)}
                            aria-label={`Delete ${inc.title}`}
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

            {pagination.totalPages > 1 && (
              <div className="pagination-bar" style={{ padding: '0.75rem 1rem' }}>
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
                    }
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {createOpen && (
        <Modal title="Report Incident" onClose={() => setCreateOpen(false)}>
          {formError && (
            <div className="alert-error" role="alert">
              {formError}
            </div>
          )}
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="field">
              <label htmlFor="inc-service">Affected Service</label>
              <select
                id="inc-service"
                className="select"
                value={createForm.serviceId}
                onChange={(e) =>
                  setCreateForm({ ...createForm, serviceId: e.target.value })
                }
                required
              >
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="inc-title">Title</label>
              <input
                id="inc-title"
                className="input"
                value={createForm.title}
                onChange={(e) =>
                  setCreateForm({ ...createForm, title: e.target.value })
                }
                placeholder="Elevated 5xx error rate on checkout"
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="inc-severity">Severity</label>
                <select
                  id="inc-severity"
                  className="select"
                  value={createForm.severity}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, severity: e.target.value })
                  }
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="inc-status">Initial Status</label>
                <select
                  id="inc-status"
                  className="select"
                  value={createForm.status}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, status: e.target.value })
                  }
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="mitigated">Mitigated</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="inc-desc">Description</label>
              <textarea
                id="inc-desc"
                rows={4}
                className="textarea"
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm({ ...createForm, description: e.target.value })
                }
                placeholder="Impact summary, alert source, and affected endpoints..."
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Submitting...' : 'Create Incident'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
