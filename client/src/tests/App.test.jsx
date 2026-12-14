import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { IncidentDetailPage } from '../pages/IncidentDetailPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { ServiceDetailPage } from '../pages/ServiceDetailPage.jsx';
import { ServicesPage } from '../pages/ServicesPage.jsx';

describe('CloudPulse Frontend Workflows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('fills demo credentials and displays API error on failed login', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        error: { message: 'Invalid email or password' },
      }),
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /fill seeded demo credentials/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue('demo@cloudpulse.dev');

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password'
    );
  });

  it('renders summary strip, active incidents, and recent deployments on overview', async () => {
    localStorage.setItem('cloudpulse_token', 'fake-jwt-token');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          services: { total: 4, healthy: 3, degraded: 1, down: 0 },
          incidents: {
            total: 2,
            open: 1,
            investigating: 0,
            mitigated: 0,
            resolved: 1,
            criticalActive: 1,
            avgResolutionMinutes: 45,
          },
          activeIncidents: [
            {
              _id: 'inc-1',
              title: 'Checkout timeout spike',
              severity: 'critical',
              status: 'open',
              createdAt: new Date().toISOString(),
              serviceId: { _id: 'svc-1', name: 'checkout-api' },
            },
          ],
          recentDeployments: [
            {
              _id: 'dep-1',
              version: 'v3.4.2',
              environment: 'production',
              status: 'success',
              deployedAt: new Date().toISOString(),
              serviceId: { _id: 'svc-1', name: 'checkout-api' },
            },
          ],
        },
      }),
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Service Health & Triage')).toBeInTheDocument();
    expect(screen.getByText('Checkout timeout spike')).toBeInTheDocument();
    expect(screen.getByText('v3.4.2')).toBeInTheDocument();
    expect(screen.getByText('45m')).toBeInTheDocument();
  });

  it('renders incident detail workspace and appends timeline notes', async () => {
    const user = userEvent.setup();
    localStorage.setItem('cloudpulse_token', 'fake-jwt-token');

    const baseIncident = {
      _id: 'inc-42',
      title: 'Webhook queue lag',
      description: 'HTTP pool exhaustion after v1.12.0 deploy.',
      severity: 'high',
      status: 'investigating',
      createdAt: new Date().toISOString(),
      serviceId: { _id: 'svc-2', name: 'webhook-dispatcher', environment: 'production' },
      timelineNotes: [
        {
          _id: 'n-1',
          authorName: 'Varun S',
          message: 'Incident opened',
          createdAt: new Date().toISOString(),
        },
      ],
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { incident: baseIncident } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            incident: {
              ...baseIncident,
              timelineNotes: [
                ...baseIncident.timelineNotes,
                {
                  _id: 'n-2',
                  authorName: 'Varun S',
                  message: 'Capped outbound socket pool to 64',
                  createdAt: new Date().toISOString(),
                },
              ],
            },
          },
        }),
      });

    render(
      <MemoryRouter initialEntries={['/incidents/inc-42']}>
        <Routes>
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Webhook queue lag')).toBeInTheDocument();
    const noteInput = screen.getByPlaceholderText(/record diagnostic finding/i);
    await user.type(noteInput, 'Capped outbound socket pool to 64');
    await user.click(screen.getByRole('button', { name: /post update/i }));

    await waitFor(() => {
      expect(screen.getByText('Capped outbound socket pool to 64')).toBeInTheDocument();
    });
  });

  it('renders service detail page with linked deployments and incidents', async () => {
    localStorage.setItem('cloudpulse_token', 'fake-jwt-token');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          service: {
            _id: 'svc-1',
            name: 'checkout-api',
            environment: 'production',
            ownerTeam: 'Orders',
            healthStatus: 'healthy',
            uptimeTarget: 99.95,
            description: 'Cart validation and payment intents.',
            updatedAt: new Date().toISOString(),
          },
          incidents: [],
          deployments: [
            {
              _id: 'dep-9',
              version: 'v3.4.2',
              commitSha: '9d21a4b',
              status: 'success',
              deployedAt: new Date().toISOString(),
            },
          ],
        },
      }),
    });

    render(
      <MemoryRouter initialEntries={['/services/svc-1']}>
        <Routes>
          <Route path="/services/:id" element={<ServiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('checkout-api')).toBeInTheDocument();
    expect(screen.getByText('Orders')).toBeInTheDocument();
    expect(screen.getByText('v3.4.2')).toBeInTheDocument();
  });

  it('renders empty state when no services match filters', async () => {
    localStorage.setItem('cloudpulse_token', 'fake-jwt-token');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { services: [] } }),
    });

    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(
        'No services match your filters. Register a service to start tracking.'
      )
    ).toBeInTheDocument();
  });
});
