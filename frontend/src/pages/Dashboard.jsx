import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { FaWallet, FaTasks, FaClipboardCheck, FaExclamationTriangle, FaArrowRight } from 'react-icons/fa';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ postedTasks: 0, enrolledTasks: 0, walletBalance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [posted, enrolled, wallet] = await Promise.all([
          api.get('/tasks/my-posted'),
          api.get('/tasks/my-enrolled'),
          api.get('/wallet'),
        ]);
        setStats({
          postedTasks: posted.data.length,
          enrolledTasks: enrolled.data.length,
          walletBalance: wallet.data.balance,
        });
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

  const cards = [
    { icon: FaWallet, label: 'Wallet Balance', value: `Rs. ${stats.walletBalance}` },
    { icon: FaTasks, label: 'Tasks Posted', value: stats.postedTasks },
    { icon: FaClipboardCheck, label: 'Tasks Enrolled', value: stats.enrolledTasks },
  ];

  return (
    <div className="page">
      <h1 className="page-title mb-2">Welcome back, {user?.name}!</h1>
      <p className="text-muted mb-6">Here's what's happening with your account.</p>

      {!user?.isVerified && (
        <div className="alert alert-warning mb-6 flex items-center gap-3">
          <FaExclamationTriangle className="text-warning text-xl shrink-0" />
          <div>
            <p className="font-medium">Account not verified</p>
            <p className="text-sm">
              Verify your account to post tasks.{' '}
              <Link to="/verify" className="underline font-semibold">Verify Now</Link>
            </p>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-5 mb-8">
        {cards.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-6">
            <div className="flex items-center gap-4">
              <div className="grid place-items-center w-12 h-12 rounded-xl bg-primary-soft text-primary text-xl">
                <Icon />
              </div>
              <div>
                <p className="text-sm text-muted">{label}</p>
                <p className="text-2xl font-bold text-foreground">{value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <Link to="/tasks" className="card card-hover p-6 flex items-center justify-between group">
          <div>
            <h3 className="section-title">Browse Tasks</h3>
            <p className="text-sm text-muted mt-1">Find tasks and start earning</p>
          </div>
          <FaArrowRight className="text-primary transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/post-task" className="card card-hover p-6 flex items-center justify-between group">
          <div>
            <h3 className="section-title">Post a Task</h3>
            <p className="text-sm text-muted mt-1">Get work done by the community</p>
          </div>
          <FaArrowRight className="text-primary transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
