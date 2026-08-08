import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import './App.css';
import { generateGeminiInsight, getCurrentUser, loadOperations, login, reviewPrediction } from './api';

const rolePermissions = {
  'Operations Admin': ['dashboard', 'workflows', 'forecasts', 'tasks', 'predictions', 'anomalies', 'actions', 'reports', 'notifications', 'users', 'audit'],
  Manager: ['dashboard', 'workflows', 'forecasts', 'tasks', 'predictions', 'anomalies', 'actions', 'reports', 'notifications'],
  Analyst: ['dashboard', 'forecasts', 'predictions', 'anomalies', 'reports', 'notifications'],
  'Field Staff': ['dashboard', 'workflows', 'tasks', 'notifications'],
};

const kpiCards = [
  { title: 'Acreage', value: '12,840 ha', trend: '+6.4%', detail: 'North cluster leading' },
  { title: 'Crop Stage', value: 'Flowering', trend: '+3.1%', detail: '2-week ahead of plan' },
  { title: 'Expected Yield', value: '38.2 t/ha', trend: '+4.8%', detail: 'Irrigated zones stable' },
  { title: 'Field Risk', value: '14% high', trend: '-2.1%', detail: 'Disease pressure easing' },
  { title: 'Procurement Volume', value: '6,140 bags', trend: '+8.2%', detail: 'A-grade demand rising' },
  { title: 'Quality Grade', value: '91% A-grade', trend: '+1.6%', detail: 'Sorting accuracy improving' },
  { title: 'Farmer SLA', value: '97.3%', trend: '+2.4%', detail: 'Fastest in district' },
];

const workflows = [
  { workflow: 'Crop planning', owner: 'Amina', priority: 'High', due: '09:30', status: 'In review', sla: 'Critical' },
  { workflow: 'Input distribution', owner: 'Joseph', priority: 'Medium', due: '11:00', status: 'Queued', sla: 'Watch' },
  { workflow: 'Field monitoring', owner: 'Nadia', priority: 'High', due: '12:15', status: 'Escalated', sla: 'Critical' },
  { workflow: 'Harvesting', owner: 'Benson', priority: 'Urgent', due: '14:00', status: 'On track', sla: 'Risk' },
  { workflow: 'Procurement', owner: 'Ruth', priority: 'Medium', due: '15:30', status: 'Pending', sla: 'Watch' },
  { workflow: 'Grading', owner: 'Lekan', priority: 'High', due: '16:00', status: 'Needs review', sla: 'Critical' },
  { workflow: 'Storage', owner: 'Sia', priority: 'Low', due: '18:00', status: 'Booked', sla: 'Normal' },
  { workflow: 'Market linkage', owner: 'Marco', priority: 'Medium', due: '19:00', status: 'Approved', sla: 'Normal' },
];

const forecastSeries = [
  { label: 'Demand', value: 78, target: 72, type: 'forecast' },
  { label: 'Workload', value: 84, target: 80, type: 'forecast' },
  { label: 'Capacity', value: 69, target: 74, type: 'capacity' },
  { label: 'Risk', value: 44, target: 36, type: 'risk' },
];

const heatmap = [
  { zone: 'North', value: '92%', state: 'Healthy' },
  { zone: 'Central', value: '78%', state: 'Watch' },
  { zone: 'Coastal', value: '64%', state: 'Critical' },
  { zone: 'Riverine', value: '88%', state: 'Healthy' },
];

const tasks = [
  { task: 'Assign field officers', owner: 'Nadia', status: 'Assigned', due: 'Today', escalation: 'Pending' },
  { task: 'Approve input delivery', owner: 'Amina', status: 'Awaiting approval', due: 'Tomorrow', escalation: 'Escalated' },
  { task: 'Rebalance storage lanes', owner: 'Sia', status: 'Planned', due: '2 days', escalation: 'Normal' },
];

const predictions = [
  { title: 'Harvest demand', confidence: '0.91', model: 'Gemini Forecast v3.2', explanation: 'Sustained acreage growth and better irrigation availability are pushing demand upward.', source: 'Acreage + rainfall + procurement history', timestamp: '08:20' },
  { title: 'Field staffing load', confidence: '0.84', model: 'Ops Risk v1.7', explanation: 'Flowering stages will increase monitoring load in the coastal belt.', source: 'Crop stage + field observations', timestamp: '08:05' },
  { title: 'SLA risk', confidence: '0.78', model: 'Risk Scorer v2.1', explanation: 'High-priority queues and delayed input deliveries are elevating service risk.', source: 'Queue age + SLA rules', timestamp: '07:55' },
];

const anomalies = [
  { title: 'Procurement spike', severity: 'High', confidence: '0.89', summary: 'Purchase orders rose 18% above expected after a weather alert.', status: 'Pending review' },
  { title: 'Storage humidity anomaly', severity: 'Medium', confidence: '0.76', summary: 'Humidity variance is above the threshold for two adjacent warehouses.', status: 'Approved' },
];

const actions = [
  { action: 'Advance harvest crew to North cluster', impact: 'Reduce spoilage by 9%', owner: 'Manager', status: 'Pending approval' },
  { action: 'Release extra fertilizer', impact: 'Protect 1,200 ha', owner: 'Operations Admin', status: 'Approved' },
  { action: 'Open emergency grading shift', impact: 'Improve SLA by 4%', owner: 'Analyst', status: 'Deferred' },
];

const reports = [
  { name: 'Morning command report', owner: 'Amina', updated: '10 mins ago', status: 'Ready' },
  { name: 'Weekly SLA review', owner: 'Nadia', updated: '1 hr ago', status: 'Queued' },
];

const notifications = [
  { title: 'New field risk alert', detail: 'Coastal cluster needs inspection', urgent: true, status: 'Unread' },
  { title: 'Approval request', detail: 'Harvest reallocation review', urgent: false, status: 'Assigned' },
  { title: 'AI prediction updated', detail: 'Demand forecast confidence improved', urgent: false, status: 'Read' },
];

const users = [
  { name: 'Maya Chen', role: 'Operations Admin', status: 'Active', lastLogin: '2 hours ago' },
  { name: 'Derrick Flores', role: 'Manager', status: 'Active', lastLogin: '1 day ago' },
  { name: 'Khadija Noor', role: 'Analyst', status: 'Pending', lastLogin: '3 days ago' },
  { name: 'Peter Osei', role: 'Field Staff', status: 'Active', lastLogin: '6 hours ago' },
];

const auditEntries = [
  { user: 'Maya Chen', action: 'Approved override', entity: 'Harvest plan', outcome: 'Success', created: '08:22' },
  { user: 'Derrick Flores', action: 'Exported CSV', entity: 'SLA report', outcome: 'Success', created: '07:40' },
  { user: 'Khadija Noor', action: 'Rejected AI output', entity: 'Demand forecast', outcome: 'Rejected', created: '06:15' },
];

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = window.localStorage.getItem('agrio-user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [operations, setOperations] = useState(null);
  const [dataError, setDataError] = useState('');

  useEffect(() => {
    if (user) {
      window.localStorage.setItem('agrio-user', JSON.stringify(user));
    } else {
      window.localStorage.removeItem('agrio-user');
    }
  }, [user]);

  useEffect(() => {
    if (!user?.token) {
      setOperations(null);
      return;
    }

    let active = true;
    setDataError('');

    Promise.all([
      loadOperations(user.token),
      getCurrentUser(user.token).catch(() => null),
    ])
      .then(([data, currentUser]) => {
        if (!active) return;
        if (currentUser?.user) {
          setUser((existingUser) => (existingUser && existingUser.token === user.token
            ? { ...existingUser, ...currentUser.user, token: existingUser.token, tenant: existingUser.tenant || 'Green Valley Cooperative' }
            : existingUser));
        }
        setOperations(data);
      })
      .catch((error) => {
        if (!active) return;
        setOperations(null);
        setDataError(error.message || 'Unable to load data from the backend.');
      });

    return () => { active = false; };
  }, [user?.token]);

  const handleLogin = async (email, password) => {
    const result = await login(email, password);
    setUser({ ...result.user, token: result.token, tenant: 'Green Valley Cooperative' });
  };

  const handleLogout = () => { setUser(null); setOperations(null); };
  const handlePredictionReview = async (forecast, decision, reason) => {
    await reviewPrediction(forecast.id, decision, reason, forecast.modelVersion, user.token);
  };
  const handleGeminiInsight = () => generateGeminiInsight(user.token);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
        <Route path="*" element={user ? <AppShell user={user} data={operations} dataError={dataError} searchTerm={searchTerm} onSearch={setSearchTerm} onLogout={handleLogout} onPredictionReview={handlePredictionReview} onGeminiInsight={handleGeminiInsight} /> : <Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    try {
      await onLogin(email, password);
      navigate('/dashboard');
    } catch (loginError) {
      setError(loginError.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-hero">
          <p className="eyebrow">Secure access</p>
          <h1>Agriculture Predictive Operations Command Center</h1>
          <p>Role-aware monitoring for planning, procurement, grading, storage, and market operations.</p>
        </div>
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@co-op.org" />

          <label htmlFor="password">Password</label>
          <div className="password-input">
            <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" />
            <button type="button" onClick={() => setShowPassword((current) => !current)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="login-options">
            <label className="checkbox-row">
              <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe((current) => !current)} />
              <span>Remember me</span>
            </label>
            <button type="button" className="text-button" onClick={() => setError('Password reset link sent to your inbox.')}>Forgot password</button>
          </div>

          {error ? <div className="message error">{error}</div> : null}

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="helper-text">Local demo: admin@coop.com / Password123!</p>
        </form>
      </div>
    </div>
  );
}

function RoleRoute({ allowed, children }) {
  return allowed ? children : <Navigate to="/dashboard" replace />;
}

function AppShell({ user, data, dataError, searchTerm, onSearch, onLogout, onPredictionReview, onGeminiInsight }) {
  const location = useLocation();
  const permittedPages = rolePermissions[user.role] || [];

  const routes = [
    { key: 'dashboard', to: '/dashboard', label: 'Operations dashboard', title: 'Operations dashboard', subtitle: 'Live KPI view for acreage, field risk, procurement and SLA' },
    { key: 'workflows', to: '/workflows', label: 'Workflow queues', title: 'Live workflow queues', subtitle: 'Track owners, priorities and SLA exposure' },
    { key: 'forecasts', to: '/forecasts', label: 'Forecasts', title: 'Forecast & capacity analysis', subtitle: 'Demand, workload and capacity heatmaps' },
    { key: 'tasks', to: '/tasks', label: 'Task assignment', title: 'Task assignment & escalation', subtitle: 'Resourcing and scenario planning' },
    { key: 'predictions', to: '/predictions', label: 'Predictions', title: 'Demand and workload predictions', subtitle: 'AI outputs with confidence and explanation' },
    { key: 'anomalies', to: '/anomalies', label: 'Anomalies', title: 'Anomaly & risk explanations', subtitle: 'Review alerts and evidence' },
    { key: 'actions', to: '/actions', label: 'Preventive actions', title: 'Preventive actions & outcome tracking', subtitle: 'Approve, reject or override essential actions' },
    { key: 'reports', to: '/reports', label: 'Reports', title: 'Reports & analytics', subtitle: 'Export-ready analysis and history' },
    { key: 'notifications', to: '/notifications', label: 'Notifications', title: 'Notifications', subtitle: 'Assignments, approvals and service alerts' },
    { key: 'users', to: '/users', label: 'Users', title: 'User & role management', subtitle: 'Manage access and role controls' },
    { key: 'audit', to: '/audit', label: 'Audit logs', title: 'Audit logs & system settings', subtitle: 'Secure review of operational decisions' },
  ];

  const visibleRoutes = routes.filter((route) => permittedPages.includes(route.key));
  const activeRoute = visibleRoutes.find((route) => location.pathname.startsWith(route.to)) || visibleRoutes[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">AO</div>
          <div>
            <h2>AgriOps</h2>
            <p>Command center</p>
          </div>
        </div>
        <nav className="nav-list">
          {visibleRoutes.map((route) => (
            <NavLink key={route.to} to={route.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {route.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-card">
          <p className="eyebrow">Current role</p>
          <strong>{user.role}</strong>
          <p>{user.tenant}</p>
        </div>
      </aside>

      <div className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Operational overview</p>
            <h1>{activeRoute?.title}</h1>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <span>⌕</span>
              <input value={searchTerm} onChange={(event) => onSearch(event.target.value)} placeholder="Global search" />
            </label>
            <div className="topbar-pill">{notifications.filter((item) => item.status === 'Unread').length} unread</div>
            <button className="ghost-button" onClick={onLogout}>Sign out</button>
          </div>
        </header>

        <main className="page-content">
          {dataError ? <div className="message error">Could not load live data: {dataError}</div> : null}
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage user={user} dashboard={data?.dashboard} searchTerm={searchTerm} />} />
            <Route path="/workflows" element={<RoleRoute allowed={permittedPages.includes('workflows')}><WorkflowPage workflows={data?.workflows} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/forecasts" element={<RoleRoute allowed={permittedPages.includes('forecasts')}><ForecastPage forecasts={data?.forecasts} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/tasks" element={<RoleRoute allowed={permittedPages.includes('tasks')}><TaskPage tasks={data?.tasks} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/predictions" element={<RoleRoute allowed={permittedPages.includes('predictions')}><PredictionPage forecasts={data?.forecasts} searchTerm={searchTerm} onReview={onPredictionReview} onGenerateInsight={onGeminiInsight} /></RoleRoute>} />
            <Route path="/anomalies" element={<RoleRoute allowed={permittedPages.includes('anomalies')}><AnomalyPage searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/actions" element={<RoleRoute allowed={permittedPages.includes('actions')}><ActionPage searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/reports" element={<RoleRoute allowed={permittedPages.includes('reports')}><ReportPage reports={data?.reports} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/notifications" element={<RoleRoute allowed={permittedPages.includes('notifications')}><NotificationPage notifications={data?.notifications} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/users" element={<RoleRoute allowed={permittedPages.includes('users')}><UserPage users={data?.users} searchTerm={searchTerm} /></RoleRoute>} />
            <Route path="/audit" element={<RoleRoute allowed={permittedPages.includes('audit')}><AuditPage auditEntries={data?.audit} searchTerm={searchTerm} /></RoleRoute>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

function DashboardPage({ user, dashboard, searchTerm }) {
  const liveCards = dashboard?.summary ? Object.entries(dashboard.summary).map(([key, item]) => ({
    title: key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase()),
    value: `${item.value}${item.unit ? ` ${item.unit}` : ''}`,
    trend: item.trend,
    detail: 'Live operational metric',
  })) : kpiCards;
  const filteredCards = liveCards.filter((card) => `${card.title} ${card.detail}`.toLowerCase().includes(searchTerm.toLowerCase()));
  const [shareFeedback, setShareFeedback] = useState('');
  const shareLiveView = async () => {
    const shareData = {
      title: 'AgriOps live operations dashboard',
      text: `Live operations dashboard shared by ${user.name}.`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareFeedback('Live dashboard link shared.');
        return;
      }
      if (!navigator.clipboard) throw new Error('Clipboard access is unavailable.');
      await navigator.clipboard.writeText(shareData.url);
      setShareFeedback('Live dashboard link copied to your clipboard.');
    } catch (error) {
      if (error.name === 'AbortError') return;
      setShareFeedback('Could not share the link. Copy this page URL from your browser address bar.');
    }
  };
  return (
    <>
      <PageHeader title="Operations dashboard" subtitle={`Role-aware snapshot for ${user.role}`} actions={<button className="primary-button" onClick={shareLiveView}>Share live view</button>} />
      {shareFeedback ? <div className="message">{shareFeedback}</div> : null}
      <section className="card-grid">
        {filteredCards.map((card) => (
          <article key={card.title} className="metric-card">
            <p>{card.title}</p>
            <h3>{card.value}</h3>
            <div className="metric-meta">
              <span>{card.trend}</span>
              <small>{card.detail}</small>
            </div>
          </article>
        ))}
      </section>
      <section className="content-grid">
        <article className="panel">
          <h3>Trend view</h3>
          <div className="bar-chart">
            {forecastSeries.map((item) => (
              <div key={item.label} className="bar-row">
                <span>{item.label}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${item.value}%` }} />
                </div>
                <strong>{item.value}%</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="panel">
          <h3>Priority exceptions</h3>
          <ul className="stack-list">
            {workflows.filter((item) => item.sla !== 'Normal').slice(0, 4).map((item) => (
              <li key={item.workflow}>
                <strong>{item.workflow}</strong>
                <span>{item.owner} • {item.sla}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </>
  );
}

function WorkflowPage({ workflows: liveWorkflows, searchTerm }) {
  const queueItems = liveWorkflows?.map((item) => ({ ...item, due: item.dueTime ? new Date(item.dueTime).toLocaleString() : '—', sla: item.slaRisk })) || workflows;
  const filtered = queueItems.filter((workflow) => `${workflow.workflow} ${workflow.owner} ${workflow.status}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Live workflow queues" subtitle="Operations queues covering planning, input, monitoring, harvesting, procurement, grading, storage and market linkage" />
      <article className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Workflow</th>
              <th>Owner</th>
              <th>Priority</th>
              <th>Due time</th>
              <th>Status</th>
              <th>SLA risk</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.workflow}>
                <td>{item.workflow}</td>
                <td>{item.owner}</td>
                <td>{item.priority}</td>
                <td>{item.due}</td>
                <td>{item.status}</td>
                <td>{item.sla}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}

function ForecastPage({ forecasts: liveForecasts, searchTerm }) {
  const liveSeries = liveForecasts?.map((item) => ({ label: item.title, value: Math.round((item.confidence || 0) * 100), target: 80 })) || forecastSeries;
  const filteredHeatmap = heatmap.filter((zone) => zone.zone.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Forecast & capacity analysis" subtitle="Demand, workload and capacity heatmaps with anomaly markers and alert thresholds" />
      <section className="content-grid">
        <article className="panel">
          <h3>Demand & workload forecast</h3>
          <div className="bar-chart">
            {liveSeries.map((item) => (
              <div key={item.label} className="bar-row">
                <span>{item.label}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${item.value}%` }} />
                </div>
                <strong>{item.value}%</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="panel">
          <h3>Capacity heatmap</h3>
          <div className="heatmap-list">
            {filteredHeatmap.map((zone) => (
              <div key={zone.zone} className="heatmap-card">
                <strong>{zone.zone}</strong>
                <span>{zone.value}</span>
                <small>{zone.state}</small>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}

function TaskPage({ tasks: liveTasks, searchTerm }) {
  const assignmentItems = liveTasks?.map((item) => ({ task: item.title, owner: item.owner, status: item.status, due: item.dueTime ? new Date(item.dueTime).toLocaleString() : '—', escalation: item.slaRisk })) || tasks;
  const filtered = assignmentItems.filter((task) => `${task.task} ${task.owner}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Task assignment & escalation" subtitle="Actionable resource views, scenario planning and escalation history" />
      <section className="content-grid">
        <article className="panel">
          <h3>Assignments</h3>
          <ul className="stack-list">
            {filtered.map((item) => (
              <li key={item.task}>
                <strong>{item.task}</strong>
                <span>{item.owner} • {item.status} • due {item.due}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h3>Escalation timeline</h3>
          <ul className="stack-list">
            <li><strong>09:15</strong><span>Field officer reassigned to coastal inspection</span></li>
            <li><strong>10:05</strong><span>Manager approved temporary grading shift</span></li>
            <li><strong>11:20</strong><span>Warehouse lanes rebalanced to prevent spillover</span></li>
          </ul>
        </article>
      </section>
    </>
  );
}

function PredictionPage({ forecasts: liveForecasts, searchTerm, onReview, onGenerateInsight }) {
  const predictionItems = liveForecasts?.map((item) => ({ id: item.id, title: item.title, confidence: Number(item.confidence || 0).toFixed(2), model: item.modelVersion, modelVersion: item.modelVersion, explanation: `Forecast series: ${(item.series || []).join(', ')}`, source: 'Operational forecasting service', timestamp: new Date(item.timestamp).toLocaleTimeString() })) || predictions.map((item) => ({ ...item, id: item.title, modelVersion: item.model }));
  const filtered = predictionItems.filter((prediction) => `${prediction.title} ${prediction.model}`.toLowerCase().includes(searchTerm.toLowerCase()));
  const [feedback, setFeedback] = useState('');
  const [geminiInsight, setGeminiInsight] = useState(null);
  const [generating, setGenerating] = useState(false);
  const generateInsight = async () => {
    setGenerating(true);
    setFeedback('');
    try {
      const { insight } = await onGenerateInsight();
      setGeminiInsight(insight);
    } catch (error) {
      setFeedback(error.message || 'Gemini insight generation failed.');
    } finally {
      setGenerating(false);
    }
  };
  const submitReview = async (item, decision) => {
    const requiresReason = decision === 'rejected' || decision === 'overridden';
    const reason = requiresReason ? window.prompt(`Provide a reason to ${decision} this prediction:`) : '';
    if (requiresReason && !reason?.trim()) {
      setFeedback('A reason is required for a rejection or override.');
      return;
    }
    try {
      await onReview(item, decision, reason);
      setFeedback(`Prediction ${decision} and recorded in the audit log.`);
    } catch (error) {
      setFeedback(error.message || 'The review could not be recorded.');
    }
  };
  return (
    <>
      <PageHeader title="Demand and workload predictions" subtitle="Model outputs include confidence, evidence, timestamps and review controls" actions={<button className="primary-button" onClick={generateInsight} disabled={generating}>{generating ? 'Generating…' : 'Generate Gemini insight'}</button>} />
      {feedback ? <div className="message">{feedback}</div> : null}
      {geminiInsight ? <article className="panel prediction-card">
        <div className="prediction-topline"><h3>Gemini operational insight</h3><span className="pill">{geminiInsight.confidence ?? '—'} confidence</span></div>
        <p>{geminiInsight.explanation}</p>
        <small>Evidence: {(geminiInsight.evidence || []).join(' • ') || 'No supporting factors returned'}</small>
        <div className="prediction-footer"><span>{geminiInsight.modelVersion}</span><span>{new Date(geminiInsight.generatedAt).toLocaleString()}</span></div>
        {(geminiInsight.preventiveActions || []).map((action, index) => <div className="stack-list" key={`${action.action}-${index}`}><div><strong>{action.action}</strong><span>{action.expectedImpact} {action.requiresApproval ? '• Approval required' : ''}</span></div></div>)}
      </article> : null}
      <section className="card-grid">
        {filtered.map((item) => (
          <article key={item.title} className="panel prediction-card">
            <div className="prediction-topline">
              <h3>{item.title}</h3>
              <span className="pill">{item.confidence} confidence</span>
            </div>
            <p>{item.explanation}</p>
            <small>Source: {item.source}</small>
            <div className="prediction-footer">
              <span>{item.model}</span>
              <span>{item.timestamp}</span>
            </div>
            <div className="action-row">
              <button className="ghost-button" onClick={() => submitReview(item, 'approved')}>Approve</button>
              <button className="ghost-button" onClick={() => submitReview(item, 'rejected')}>Reject</button>
              <button className="primary-button" onClick={() => submitReview(item, 'overridden')}>Override</button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function AnomalyPage({ searchTerm }) {
  const filtered = anomalies.filter((item) => `${item.title} ${item.summary}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Anomaly & risk explanations" subtitle="AI explanation pages separate predicted versus observed outcomes" />
      <section className="card-grid">
        {filtered.map((item) => (
          <article key={item.title} className="panel">
            <div className="prediction-topline">
              <h3>{item.title}</h3>
              <span className="pill">{item.severity}</span>
            </div>
            <p>{item.summary}</p>
            <div className="prediction-footer">
              <span>{item.confidence} confidence</span>
              <span>{item.status}</span>
            </div>
            <div className="action-row">
              <button className="ghost-button">Accept</button>
              <button className="ghost-button">Correct</button>
              <button className="primary-button">Override</button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function ActionPage({ searchTerm }) {
  const filtered = actions.filter((item) => `${item.action} ${item.owner}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Preventive actions & outcome tracking" subtitle="Recommended actions include impact assumptions, constraints and approval requirements" />
      <article className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Expected impact</th>
              <th>Owner</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.action}>
                <td>{item.action}</td>
                <td>{item.impact}</td>
                <td>{item.owner}</td>
                <td>{item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}

function ReportPage({ reports: liveReports, searchTerm }) {
  const reportItems = liveReports?.map((item) => ({ name: item.name, owner: 'Operations system', updated: item.generatedAt ? new Date(item.generatedAt).toLocaleString() : '—', status: item.status })) || reports;
  const filtered = reportItems.filter((item) => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Reports & analytics" subtitle="Live report history and export-ready analysis for management teams" actions={<><button className="ghost-button">Export CSV</button><button className="primary-button">Export PDF</button></>} />
      <section className="content-grid">
        <article className="panel">
          <h3>Generated reports</h3>
          <ul className="stack-list">
            {filtered.map((item) => (
              <li key={item.name}>
                <strong>{item.name}</strong>
                <span>{item.owner} • {item.updated} • {item.status}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h3>Key sections</h3>
          <ul className="stack-list">
            <li><strong>Acreage</strong><span>Crop stage and expected yield</span></li>
            <li><strong>Risk</strong><span>Anomalies and SLA-risk alerts</span></li>
            <li><strong>Resource planning</strong><span>Escalation and approvals</span></li>
          </ul>
        </article>
      </section>
    </>
  );
}

function NotificationPage({ notifications: liveNotifications, searchTerm }) {
  const notificationItems = liveNotifications?.map((item) => ({ title: item.title, detail: item.message, urgent: ['urgent', 'critical', 'high'].includes(item.severity), status: item.unread ? 'Unread' : 'Read' })) || notifications;
  const filtered = notificationItems.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Notifications" subtitle="Assignments, approvals and alert updates are grouped by urgency and ownership" />
      <article className="panel">
        <ul className="stack-list">
          {filtered.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong>
              <span>{item.detail}</span>
              <div className="prediction-footer">
                <span>{item.urgent ? 'Urgent' : 'Routine'}</span>
                <span>{item.status}</span>
              </div>
            </li>
          ))}
        </ul>
      </article>
    </>
  );
}

function UserPage({ users: liveUsers, searchTerm }) {
  const userItems = liveUsers?.map((item) => ({ name: item.name, role: item.role, status: item.status, lastLogin: item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : 'Never' })) || users;
  const filtered = userItems.filter((item) => `${item.name} ${item.role}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="User & role management" subtitle="Least-privilege access controls for operations admins, managers, analysts and field staff" actions={<button className="primary-button">Add user</button>} />
      <article className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.role}</td>
                <td>{item.status}</td>
                <td>{item.lastLogin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}

function AuditPage({ auditEntries: liveAuditEntries, searchTerm }) {
  const auditItems = liveAuditEntries?.map((item) => ({ user: item.actorName || item.actor_name, action: item.action, entity: item.entity, outcome: item.outcome, created: item.createdAt || item.created_at })) || auditEntries;
  const filtered = auditItems.filter((item) => `${item.user} ${item.action} ${item.entity}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return (
    <>
      <PageHeader title="Audit logs & system settings" subtitle="Append-only audit history for approvals, overrides and configuration changes" />
      <article className="panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Outcome</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={`${item.user}-${item.created}`}>
                <td>{item.user}</td>
                <td>{item.action}</td>
                <td>{item.entity}</td>
                <td>{item.outcome}</td>
                <td>{item.created}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}

export default App;
