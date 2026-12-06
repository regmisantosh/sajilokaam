import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import AdminNav from '../../components/AdminNav';
import { FaUsers, FaTasks, FaMoneyBillWave, FaUserCheck, FaArrowRight } from 'react-icons/fa';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/admin/stats');
        if (!cancelled) setStats(data);
      } catch {
        console.error('Failed to fetch stats');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = [
    {
      icon: FaUsers,
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      sub: `${stats?.verifiedUsers ?? 0} verified`,
      to: '/admin/users',
    },
    {
      icon: FaTasks,
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      sub: `${stats?.openTasks ?? 0} currently open`,
      to: '/admin/tasks',
    },
    {
      icon: FaMoneyBillWave,
      label: 'Pending Transactions',
      value: stats?.pendingTransactions ?? 0,
      sub: 'Deposits & withdrawals',
      highlight: (stats?.pendingTransactions ?? 0) > 0,
      to: '/admin/transactions',
    },
    {
      icon: FaUserCheck,
      label: 'Pending Verifications',
      value: stats?.pendingVerifications ?? 0,
      sub: 'ID documents awaiting review',
      highlight: (stats?.pendingVerifications ?? 0) > 0,
      to: '/admin/users',
    },
  ];

  const links = [
    {
      to: '/admin/users',
      title: 'Manage Users',
      text: 'Inspect user profiles, review ID verification documents, and audit transaction ledgers.',
    },
    {
      to: '/admin/tasks',
      title: 'Manage Tasks',
      text: 'Monitor active microtasks, inspect worker submissions, and close tasks early if needed.',
    },
    {
      to: '/admin/transactions',
      title: 'Manage Transactions',
      text: 'Verify bank deposit receipts and approve or reject worker withdrawal requests.',
    },
  ];

  return (
    <div className="page">
      <div className="mb-6">
        <p className="eyebrow mb-1">Administration</p>
        <h1 className="page-title">Admin Console</h1>
        <p className="text-sm text-muted mt-1">
          Platform overview, verification queue, and transaction moderation.
        </p>
      </div>

      <AdminNav />

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card p-5 space-y-3">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-8 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {metrics.map(({ icon: Icon, label, value, sub, highlight, to }) => (
            <Link key={label} to={to} className="card card-hover p-5 group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {label}
                </span>
                <span
                  className={`grid place-items-center w-8 h-8 rounded-lg ${
                    highlight
                      ? 'bg-warning-soft text-warning-foreground'
                      : 'bg-surface-2 text-foreground border border-border'
                  }`}
                >
                  <Icon size={13} />
                </span>
              </div>
              <p className="text-3xl font-bold text-foreground font-mono num">{value}</p>
              <p className="text-xs text-muted mt-1.5">{sub}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {links.map(({ to, title, text }) => (
          <Link key={to} to={to} className="card card-hover p-6 flex flex-col justify-between group">
            <div>
              <h2 className="section-title mb-2 group-hover:text-primary transition">{title}</h2>
              <p className="text-sm text-muted leading-relaxed">{text}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary mt-5">
              Open section{' '}
              <FaArrowRight size={10} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
