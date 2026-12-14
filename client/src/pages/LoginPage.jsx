import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { extractErrorMessage } from '../utils/formatters.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail('demo@cloudpulse.dev');
    setPassword('DemoPass123!');
    setError('');
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand" style={{ padding: 0, marginBottom: '0.35rem' }}>
          <span className="brand-mark" aria-hidden="true" />
          <span>CloudPulse</span>
        </div>
        <p className="page-subtitle" style={{ marginBottom: '1.1rem' }}>
          Sign in to your service &amp; incident workspace.
        </p>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={fillDemoCredentials}
          >
            Fill seeded demo credentials
          </button>
        </form>

        <p
          style={{
            marginTop: '1rem',
            marginBottom: 0,
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
