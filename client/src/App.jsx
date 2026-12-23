import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import {
  LayoutDashboard, Ticket, History, Users, Settings, LogOut,
  ArrowUpRight, Clock3, CheckCircle2, UsersRound, Radio,
  Plus, ChevronRight, Activity, ShieldCheck, Building2
} from 'lucide-react';

const API = 'http://localhost:5000/api';
const api = axios.create({ baseURL: API });

const sectorOptions = [
  ['education', 'Education'],
  ['banking', 'Banking & Finance'],
  ['healthcare', 'Healthcare'],
  ['government', 'Government & Passport'],
  ['business', 'Business & Customer Service'],
  ['salon', 'Salon & Personal Services'],
  ['other', 'Other Services']
];

const staffRoles = [
  'staff', 'admin', 'orgAdmin', 'branchManager',
  'agent', 'superAdmin'
];

const adminRoles = [
  'admin', 'orgAdmin', 'superAdmin'
];

function App() {
  // All three portals use the same login page.
  const [portal, setPortal] = useState('customer');

  const [token, setToken] = useState(localStorage.getItem('ql-token') || '');
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('ql-user') || 'null')
  );

  const [page, setPage] = useState('Overview');
  const [data, setData] = useState({
    tickets: [],
    mine: [],
    position: null,
    waitMinutes: 0,
    paused: false
  });

  const [history, setHistory] = useState([]);
  const [overview, setOverview] = useState(null);
  const [notice, setNotice] = useState('');
  const [login, setLogin] = useState({ email: '', password: '' });
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [service, setService] = useState('');
  const [services, setServices] = useState([]);
  const [sector, setSector] = useState('education');
  const [organizations, setOrganizations] = useState([]);
  const [organizationSlug, setOrganizationSlug] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }, [token]);

  const flash = message => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3500);
  };

  async function loadOrganizations(selectedSector) {
    try {
      const response = await api.get('/organizations', {
        params: { sector: selectedSector }
      });

      setOrganizations(response.data);

      if (response.data.length) {
        setOrganizationSlug(response.data[0].slug);
      } else {
        setOrganizationSlug('');
      }
    } catch {
      flash('Unable to load organizations');
    }
  }

  useEffect(() => {
    if (!token && portal === 'customer') {
      loadOrganizations(sector);
    }
  }, [sector, token, portal]);

  async function refresh() {
    if (!token) return;

    try {
      const response = await api.get('/queue');
      setData(response.data);

      if (user?.role === 'admin' ||
          user?.role === 'orgAdmin' ||
          user?.role === 'superAdmin') {
        const adminResponse = await api.get('/admin/overview');
        setOverview(adminResponse.data);
      }
    } catch (error) {
      flash(error.response?.data?.message || 'Unable to load queue');
    }
  }

  useEffect(() => {
    if (!token) return;

    refresh();

    api.get('/services')
      .then(response => {
        if (response.data.length) {
          setServices(response.data.map(item => item.name));
          setService(response.data[0].name);
        }
      })
      .catch(() => {});

    // Customer notification: connect using the logged-in user's JWT.
    const socket = io('http://localhost:5000', {
  auth: { token }
});

socket.on('queue:update', refresh);

socket.on('token:called', notification => {
  flash(notification.message);
});

return () => socket.disconnect();
  }, [token]);

  async function submitAuth(event) {
    event.preventDefault();

    if (portal === 'customer' && register && !organizationSlug) {
      flash('Please select an organization');
      return;
    }

    setLoading(true);

    try {
      const payload = register
        ? {
            name,
            email: login.email,
            password: login.password,
            sector,
            organizationSlug
          }
        : {
            ...login,
            sector,
            organizationSlug
          };

      const response = await api.post(
        register ? '/auth/register' : '/auth/login',
        payload
      );

      const loggedUser = response.data.user;

      // Staff portal role verification.
      if (portal === 'staff' && !staffRoles.includes(loggedUser.role)) {
        flash('This account does not have staff access');
        return;
      }

      // Admin portal role verification.
      if (portal === 'admin' && !adminRoles.includes(loggedUser.role)) {
        flash('This account does not have admin access');
        return;
      }

      // Prevent staff/admin accounts from entering customer portal.
      if (portal === 'customer' && staffRoles.includes(loggedUser.role)) {
        flash('Please select the correct staff or admin portal');
        return;
      }

      localStorage.setItem('ql-token', response.data.token);
      localStorage.setItem('ql-user', JSON.stringify(loggedUser));

      setToken(response.data.token);
      setUser(loggedUser);

      setPage(
        portal === 'customer'
          ? 'Overview'
          : portal === 'staff'
          ? 'Staff'
          : 'Admin'
      );

      flash('Welcome to QueueLess');
    } catch (error) {
      flash(error.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('ql-token');
    localStorage.removeItem('ql-user');

    setToken('');
    setUser(null);
    setPortal('customer');
    setRegister(false);
    setPage('Overview');
  }

  async function act(path, body) {
    try {
      await api.post(path, body || {});
      await refresh();
      flash('Queue updated successfully');
    } catch (error) {
      flash(error.response?.data?.message || 'Action failed');
    }
  }

  async function loadHistory() {
    try {
      const response = await api.get('/queue/history');
      setHistory(response.data);
      setPage('History');
    } catch {
      flash('Unable to load history');
    }
  }

  const active = data.tickets || [];

  const mine = (data.mine || []).find(ticket =>
    ['waiting', 'called'].includes(ticket.status)
  );

  const isStaff = staffRoles.includes(user?.role);
  const isAdmin = adminRoles.includes(user?.role);

  // Login / Registration
  if (!token) {
    return (
      <div className="auth">
        <div className="auth-brand">
          <div className="logo"><Radio size={22} /></div>
          <span>QueueLess</span>
        </div>

        <div className="auth-card">

          {/* Single-page portal selector */}
          <div className="portal-selector">
            <button
              type="button"
              className={portal === 'customer' ? 'portal-option active' : 'portal-option'}
              onClick={() => {
                setPortal('customer');
                setRegister(false);
              }}
            >
              Customer
            </button>

            <button
              type="button"
              className={portal === 'staff' ? 'portal-option active' : 'portal-option'}
              onClick={() => {
                setPortal('staff');
                setRegister(false);
              }}
            >
              Staff
            </button>

            <button
              type="button"
              className={portal === 'admin' ? 'portal-option active' : 'portal-option'}
              onClick={() => {
                setPortal('admin');
                setRegister(false);
              }}
            >
              Admin
            </button>
          </div>

          <div className="eyebrow">
            {portal === 'customer'
              ? 'SMART QUEUE MANAGEMENT'
              : portal === 'staff'
              ? 'STAFF PORTAL'
              : 'ADMINISTRATION PORTAL'}
          </div>

          <h1>
            {register
              ? 'Create your account'
              : portal === 'customer'
              ? 'Welcome back'
              : portal === 'staff'
              ? 'Staff sign in'
              : 'Admin sign in'}
          </h1>

          <p>
            {portal === 'customer'
              ? 'Spend less time waiting. Know exactly where you stand.'
              : 'Sign in to access your authorized workspace.'}
          </p>

          <form onSubmit={submitAuth}>
            {portal === 'customer' && (
              <>
                <label>
                  Sector
                  <select
                    value={sector}
                    onChange={event => setSector(event.target.value)}
                  >
                    {sectorOptions.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Organization
                  <select
                    value={organizationSlug}
                    onChange={event => setOrganizationSlug(event.target.value)}
                    required
                  >
                    <option value="">Select organization</option>
                    {organizations.map(org => (
                      <option key={org.slug} value={org.slug}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {register && portal === 'customer' && (
              <label>
                Full name
                <input
                  required
                  value={name}
                  onChange={event => setName(event.target.value)}
                  placeholder="Your name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                value={login.email}
                onChange={event => setLogin({
                  ...login,
                  email: event.target.value
                })}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                required
                type="password"
                value={login.password}
                onChange={event => setLogin({
                  ...login,
                  password: event.target.value
                })}
                placeholder="Enter password"
              />
            </label>

            <button className="primary wide" disabled={loading}>
              {loading
                ? 'Please wait…'
                : register
                ? 'Create account'
                : 'Sign in'}
              <ChevronRight size={17} />
            </button>
          </form>

          {portal === 'customer' && (
            <div className="auth-bottom">
              {register
                ? 'Already have an account?'
                : 'New to QueueLess?'}
              {' '}
              <button
                type="button"
                className="link"
                onClick={() => setRegister(!register)}
              >
                {register ? 'Sign in' : 'Create account'}
              </button>
            </div>
          )}

          {portal !== 'customer' && (
            <div className="auth-bottom">
              Authorized personnel only.
            </div>
          )}
        </div>

        <div className="auth-foot">
          <ShieldCheck size={15} />
          Secure access • Live queue updates
        </div>

        {notice && <div className="toast">{notice}</div>}
      </div>
    );
  }

  // Prevent customer accounts from opening Staff or Admin pages.
  if (portal === 'staff' && !isStaff) {
    return (
      <div className="auth">
        <div className="auth-card">
          <h1>Access denied</h1>
          <p>This account is not authorized for the Staff Portal.</p>
          <button className="primary wide" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (portal === 'admin' && !isAdmin) {
    return (
      <div className="auth">
        <div className="auth-card">
          <h1>Access denied</h1>
          <p>This account is not authorized for the Admin Portal.</p>
          <button className="primary wide" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const navItems = portal === 'customer'
    ? ['Overview', 'My Ticket', 'History']
    : portal === 'staff'
    ? ['Staff']
    : ['Admin'];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo"><Radio size={21} /></div>
          <div>
            QueueLess
            <small>
              {portal === 'customer'
                ? 'CUSTOMER PORTAL'
                : portal === 'staff'
                ? 'STAFF WORKSPACE'
                : 'ADMINISTRATION'}
            </small>
          </div>
        </div>

        <div className="workspace">
          <div className="work-icon"><Building2 size={18} /></div>
          <div>
            {user?.organizationName || 'Your Service Center'}
            <small>{user?.sector || 'Queue operations'}</small>
          </div>
          <span className="dot" />
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {navItems.map(item => (
            <button
              key={item}
              className={page === item ? 'selected' : ''}
              onClick={() => item === 'History' ? loadHistory() : setPage(item)}
            >
              {item === 'Overview' && <LayoutDashboard size={18} />}
              {item === 'My Ticket' && <Ticket size={18} />}
              {item === 'History' && <History size={18} />}
              {item === 'Staff' && <Users size={18} />}
              {item === 'Admin' && <Settings size={18} />}
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help">
            <div className="help-icon"><ShieldCheck size={18} /></div>
            <b>Need assistance?</b>
            <p>Our service team is here to help you.</p>
            <span>Contact support <ArrowUpRight size={14} /></span>
          </div>

          <div className="profile">
            <div className="avatar">
              {user?.name?.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <b>{user?.name}</b>
              <small>{user?.role} account</small>
            </div>
            <button onClick={logout} title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <span className="crumb">Workspace /</span> <b>{page}</b>
          </div>
          <div className="header-right">
            <span className="live"><i /> LIVE SYSTEM</span>
            <div className="avatar small">
              {user?.name?.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          <div className="welcome">
            <div>
              <div className="eyebrow">
                {portal === 'customer'
                  ? 'CUSTOMER SERVICE'
                  : portal === 'staff'
                  ? 'QUEUE OPERATIONS'
                  : 'ADMINISTRATION'}
              </div>

              <h1>
                {page === 'Overview'
                  ? 'Welcome, ' + user.name.split(' ')[0]
                  : page}
              </h1>

              <p>
                {portal === 'customer'
                  ? 'Track your token and service progress.'
                  : portal === 'staff'
                  ? 'Manage your organization’s queue.'
                  : 'Manage organizations and platform operations.'}
              </p>
            </div>

            <div className="date-chip">
              <Clock3 size={16} /> Queue updates live
            </div>
          </div>

          {page === 'Overview' && portal === 'customer' && (
            <>
              <div className="stats">
                <Stat
                  icon={<UsersRound />}
                  label="People waiting"
                  value={active.filter(t => t.status === 'waiting').length}
                  note="In the active queue"
                  color="blue"
                />

                <Stat
                  icon={<Radio />}
                  label="Now serving"
                  value={active.find(t => t.status === 'called')?.token || '—'}
                  note="At the service counter"
                  color="purple"
                />

                <Stat
                  icon={<Clock3 />}
                  label="Est. wait time"
                  value={`${data.waitMinutes || 0} min`}
                  note="Based on recent service times"
                  color="orange"
                />

                <Stat
                  icon={<CheckCircle2 />}
                  label="Completed"
                  value={overview?.completed || 0}
                  note="Successfully served"
                  color="green"
                />
              </div>

              <div className="grid">
                <section className="panel queue-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Live queue</h2>
                      <p>Monitor current tokens and service progress</p>
                    </div>
                    <span className="live-pill"><i /> Live</span>
                  </div>

                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Token</th>
                          <th>Service</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {active.length ? active.map(ticket => (
                          <tr key={ticket._id}>
                            <td>
                              <b className="token">{ticket.token}</b>
                            </td>
                            <td>{ticket.service}</td>
                            <td>
                              <span className={'status ' + ticket.status}>
                                {ticket.status}
                              </span>
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan="3" className="empty">
                              No active queue tokens.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="panel join-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Join the queue</h2>
                      <p>Get your digital ticket in seconds</p>
                    </div>
                    <div className="join-icon"><Ticket /></div>
                  </div>

                  {mine ? (
                    <div className="ticket-card">
                      <span className="ticket-label">YOUR ACTIVE TOKEN</span>
                      <h2>{mine.token}</h2>
                      <div className="ticket-service">{mine.service}</div>

                      <div className="ticket-position">
                        <div>
                          <small>Queue position</small>
                          <b>{data.position || '—'}</b>
                        </div>
                        <div>
                          <small>Est. waiting</small>
                          <b>{data.waitMinutes || 0} min</b>
                        </div>
                      </div>

                      <span className={'status ' + mine.status}>
                        {mine.status}
                      </span>

                      {mine.status === 'waiting' && (
                        <button
                          className="secondary wide"
                          onClick={() => act(`/queue/${mine._id}/cancel`)}
                        >
                          Cancel ticket
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <label className="service-label">
                        Select a service
                      </label>

                      <select
                        value={service}
                        onChange={e => setService(e.target.value)}
                      >
                        {services.map(item => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>

                      <div className="join-note">
                        <Clock3 size={16} />
                        <span>
                          You'll receive a token and live queue updates.
                        </span>
                      </div>

                      <button
                        className="primary wide"
                        onClick={() => act('/queue/join', { service })}
                      >
                        <Plus size={18} /> Get a digital ticket
                      </button>
                    </>
                  )}
                </section>
              </div>

              <section className="bottom-banner">
                <div className="banner-icon"><Activity /></div>
                <div>
                  <b>Less waiting. Better service.</b>
                  <p>
                    QueueLess keeps everyone informed with live updates.
                  </p>
                </div>
                <span className="banner-badge">REAL-TIME ENABLED</span>
              </section>
            </>
          )}

          {page === 'My Ticket' && portal === 'customer' && (
            <section className="panel">
              <h2>Your queue ticket</h2>

              {mine ? (
                <div className="ticket-card wide-ticket">
                  <h1>{mine.token}</h1>
                  <p>{mine.service}</p>
                  <b>
                    Position: {data.position} • Estimated wait: {data.waitMinutes} min
                  </b>
                  <span className={'status ' + mine.status}>
                    {mine.status}
                  </span>
                </div>
              ) : (
                <p>
                  You don't have an active token. Join a queue from Overview.
                </p>
              )}
            </section>
          )}

          {page === 'History' && portal === 'customer' && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Queue history</h2>
                  <p>Your recent tokens and service activity</p>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map(ticket => (
                    <tr key={ticket._id}>
                      <td>{ticket.token}</td>
                      <td>{ticket.service}</td>
                      <td>
                        <span className={'status ' + ticket.status}>
                          {ticket.status}
                        </span>
                      </td>
                      <td>{new Date(ticket.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {page === 'Staff' && portal === 'staff' && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Staff queue console</h2>
                  <p>Manage tokens for your organization</p>
                </div>
                <span className="live-pill"><i /> Live operations</span>
              </div>

              <div className="staff-actions">
                <button
                  className="primary"
                  onClick={() => act('/staff/next')}
                >
                  Call Next <ChevronRight />
                </button>

                <button
                  className="secondary"
                  onClick={() => act('/staff/pause')}
                >
                  Pause counter
                </button>

                <button
                  className="secondary"
                  onClick={() => act('/staff/resume')}
                >
                  Resume counter
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Visitor</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {active.map(ticket => (
                      <tr key={ticket._id}>
                        <td>{ticket.token}</td>
                        <td>{ticket.userName}</td>
                        <td>{ticket.service}</td>
                        <td>
                          <span className={'status ' + ticket.status}>
                            {ticket.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="mini"
                            onClick={() => act(`/staff/complete/${ticket._id}`)}
                          >
                            Complete
                          </button>

                          <button
                            className="mini"
                            onClick={() => act(`/staff/skip/${ticket._id}`)}
                          >
                            Skip
                          </button>

                          <button
                            className="mini"
                            onClick={() => act(`/staff/recall/${ticket._id}`)}
                          >
                            Recall
                          </button>
                        </td>
                      </tr>
                    ))}

                    {!active.length && (
                      <tr>
                        <td colSpan="5" className="empty">
                          No active tokens.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {page === 'Admin' && portal === 'admin' && (
            <section className="panel">
              <h2>Administration Overview</h2>
              <p>Registered users: {overview?.users ?? '—'}</p>
              <p>Waiting tokens: {overview?.waiting ?? '—'}</p>
              <p>Completed tokens: {overview?.completed ?? '—'}</p>
              <p>
                Organization and staff management requires protected admin API endpoints.
              </p>
            </section>
          )}
        </div>

        <footer>
          © 2026 QueueLess
          <span>Built for better service experiences</span>
        </footer>
      </main>

      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}

function Stat({ icon, label, value, note, color }) {
  return (
    <div className="stat">
      <div className={'stat-icon ' + color}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

export default App;