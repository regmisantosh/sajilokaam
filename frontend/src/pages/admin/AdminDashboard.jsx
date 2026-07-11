import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { FaUsers, FaTasks, FaMoneyBillWave, FaUserCheck, FaArrowRight } from 'react-icons/fa';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/admin/stats');
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  const metrics = [
    { icon: FaUsers, label: 'Total Users', value: stats?.totalUsers, sub: `${stats?.verifiedUsers} verified` },
    { icon: FaTasks, label: 'Total Tasks', value: stats?.totalTasks, sub: `${stats?.openTasks} open` },
    { icon: FaMoneyBillWave, label: 'Pending Transactions', value: stats?.pendingTransactions },
    { icon: FaUserCheck, label: 'Pending Verifications', value: stats?.pendingVerifications },
  ];

  const links = [
    { to: '/admin/users', title: 'Manage Users', text: 'View, verify, and manage users' },
    { to: '/admin/tasks', title: 'Manage Tasks', text: 'View and moderate tasks' },
    { to: '/admin/transactions', title: 'Manage Transactions', text: 'Approve deposits & withdrawals' },
  ];

  return (
    <div className="page">
      <h1 className="page-title mb-8">Admin Dashboard</h1>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {metrics.map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="card p-6">
            <div className="flex items-center gap-4">
              <div className="grid place-items-center w-12 h-12 rounded-xl bg-primary-soft text-primary text-xl">
                <Icon />
              </div>
              <div>
                <p className="text-sm text-muted">{label}</p>
                <p className="text-2xl font-bold text-foreground">{value}</p>
                {sub && <p className="text-xs text-muted">{sub}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        {links.map(({ to, title, text }) => (
          <Link key={to} to={to} className="card card-hover p-6 flex items-center justify-between group">
            <div>
              <h3 className="section-title">{title}</h3>
              <p className="text-sm text-muted mt-1">{text}</p>
            </div>
            <FaArrowRight className="text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
