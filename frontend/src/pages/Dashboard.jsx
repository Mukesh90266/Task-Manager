import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  RiFolderLine, RiTaskLine, RiTimeLine, RiAlertLine,
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const COLORS = ['var(--text-dim)', 'var(--secondary)', 'var(--primary)'];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(({ data }) => setStats(data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;

  const chartData = stats ? [
    { name: 'Todo', value: stats.tasksByStatus?.todo || 0 },
    { name: 'In Progress', value: stats.tasksByStatus?.['in-progress'] || 0 },
    { name: 'Done', value: stats.tasksByStatus?.done || 0 },
  ] : [];

  const statCards = [
    {
      label: 'Total Projects',
      value: stats?.totalProjects ?? 0,
      icon: <RiFolderLine />,
      color: 'var(--primary)',
    },
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      icon: <RiTaskLine />,
      color: 'var(--secondary)',
    },
    {
      label: 'In Progress',
      value: stats?.tasksByStatus?.['in-progress'] ?? 0,
      icon: <RiTimeLine />,
      color: '#fbbf24',
    },
    {
      label: 'Overdue',
      value: stats?.overdueTasks ?? 0,
      icon: <RiAlertLine />,
      color: 'var(--accent)',
    },
  ];

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2.5rem' }}>Dashboard</h1>
          <p className="page-subtitle" style={{ fontSize: '1.1rem', marginTop: 8 }}>
            Welcome back, <span style={{ color: '#fff', fontWeight: 700 }}>{user?.name}</span> 👋
          </p>
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((s) => (
          <div className="stat-card card" key={s.label}>
            <div className="stat-icon" style={{ color: s.color, background: 'rgba(255,255,255,0.03)' }}>
              {s.icon}
            </div>
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Tasks by Status</h3>
          {stats?.totalTasks === 0 ? (
            <div className="empty-state" style={{ padding: '60px 0' }}>
              <p>No tasks yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="45%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={8}
                  dataKey="value"
                  stroke="none"
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'var(--bg-deep)', border: '1px solid var(--border)', borderRadius: 12, boxShadow: 'var(--shadow-lg)' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  formatter={(v) => <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Recent Tasks</h3>
          {!stats?.recentTasks?.length ? (
            <div className="empty-state" style={{ padding: '40px 0' }}><p>No tasks yet</p></div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {stats.recentTasks.map((t) => (
                <div
                  key={t._id}
                  className="recent-task-row"
                  style={{ 
                    cursor: 'pointer', 
                    padding: '16px', 
                    borderRadius: '16px', 
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border)',
                    transition: 'var(--transition-smooth)'
                  }}
                  onClick={() => navigate('/tasks')}
                  onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--border-hover)'}
                  onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: 4 }}>
                      {t.title}
                    </p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>{t.project?.name}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexShrink: 0 }}>
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h3 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Recent Projects</h3>
        {!stats?.recentProjects?.length ? (
          <div className="empty-state" style={{ padding: '40px 0' }}><p>No projects yet</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Deadline</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentProjects.map((p) => (
                  <tr 
                    key={p._id} 
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/projects/${p._id}`)}
                  >
                    <td style={{ fontWeight: 600, color: '#fff' }}>{p.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{p.owner?.name}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td style={{ color: 'var(--text-dim)' }}>{formatDate(p.deadline)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

