import { ArrowLeft, MessageSquarePlus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/http.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/formatters.js';

const STATUS_ACTIONS = [
  { status: 'open', label: 'Open' },
  { status: 'investigating', label: 'Investigating' },
  { status: 'mitigated', label: 'Mitigated' },
  { status: 'resolved', label: 'Resolved' },
];

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/incidents/${id}`);
      setIncident(data.incident);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  async function handleStatusChange(nextStatus) {
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/incidents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setIncident(data.incident);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/incidents/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ message: noteMessage }),
      });
      setIncident(data.incident);
      setNoteMessage('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await apiRequest(`/incidents/${id}`, { method: 'DELETE' });
      navigate('/incidents', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--text-secondary)' }}>Loading incident...</p>;
  }

  if (error && !incident) {
    return (
      <div>
        <Link to="/incidents" className="breadcrumb">
          <ArrowLeft size={14} /> Incidents
        </Link>
        <div className="alert-error" role="alert">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link to="/incidents" className="breadcrumb">
        <ArrowLeft size={14} /> Incidents
      </Link>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">{incident.title}</h1>
            <StatusBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
          </div>
          <p className="page-subtitle">
            Service:{' '}
            {incident.serviceId?._id ? (
              <Link to={`/services/${incident.serviceId._id}`}>
                {incident.serviceId.name} ({incident.serviceId.environment})
              </Link>
            ) : (
              'Unknown'
            )}{' '}
            · Opened {formatDateTime(incident.createdAt)}
            {incident.resolvedAt ? ` · Resolved ${formatDateTime(incident.resolvedAt)}` : ''}
          </p>
        </div>

        <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
          <Trash2 size={14} />
          <span>Delete</span>
        </button>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2 className="section-title">Summary &amp; Triage State</h2>
        <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>{incident.description}</p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: '0.25rem' }}>
            Transition state:
          </span>
          {STATUS_ACTIONS.map((item) => (
            <button
              key={item.status}
              type="button"
              className={`btn btn-sm ${
                incident.status === item.status ? 'btn-primary' : 'btn-secondary'
              }`}
              disabled={saving || incident.status === item.status}
              onClick={() => handleStatusChange(item.status)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Investigation Timeline</h2>

        <div className="timeline-list">
          {incident.timelineNotes?.map((note) => (
            <div key={note._id} className="timeline-item">
              <div className="timeline-meta">
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {note.authorName}
                </span>
                <span>{formatDateTime(note.createdAt)}</span>
              </div>
              <div>{note.message}</div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '0.55rem' }}>
          <input
            className="input"
            style={{ flex: 1 }}
            value={noteMessage}
            onChange={(e) => setNoteMessage(e.target.value)}
            placeholder="Record diagnostic finding, mitigation step, or root cause..."
            required
          />
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <MessageSquarePlus size={15} />
            <span>Post Update</span>
          </button>
        </form>
      </div>
    </div>
  );
}
