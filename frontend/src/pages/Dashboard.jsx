import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import { formatRs, formatDate } from '../utils/format';
import {
  FaWallet,
  FaTasks,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaClock,
  FaArrowRight,
  FaPlus,
} from 'react-icons/fa';

const txBadge = {
  approved: 'badge-success',
  rejected: 'badge-danger',
  pending: 'badge-warning',
};

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState({
    postedTasks: [],
    enrolledTasks: [],
    walletBalance: 0,
    transactions: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      try {
        const [posted, enrolled, wallet] = await Promise.all([
          api.get('/tasks/my-posted'),
          api.get('/tasks/my-enrolled'),
          api.get('/wallet'),
        ]);
        if (!cancelled) {
          setData({
            postedTasks: posted.data,
            enrolledTasks: enrolled.data,
            walletBalance: wallet.data.balance,
            transactions: wallet.data.transactions || [],
          });
        }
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

  const recentTasks = [
    ...data.enrolledTasks.map((t) => ({ ...t, _relation: 'Enrolled' })),
    ...data.postedTasks.map((t) => ({ ...t, _relation: 'Posted' })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const recentTransactions = data.transactions.slice(0, 5);

  return (
    <div className="page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow mb-1">Overview</p>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-muted mt-1">
            Track your wallet balance, active enrollments, and posted tasks.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/tasks" className="btn btn-secondary btn-sm">
            Browse Tasks
          </Link>
          <Link to="/post-task" className="btn btn-primary btn-sm">
            <FaPlus size={11} /> Post Task
          </Link>
        </div>
      </div>

      {/* Verification notice */}
      {!user?.isVerified && (
        <div className="alert alert-warning mb-6 flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
          <div className="flex items-start gap-3">
            {user?.verificationStatus === 'pending' ? (
              <FaClock className="text-warning mt-0.5 shrink-0" size={16} />
            ) : (
              <FaExclamationTriangle className="text-warning mt-0.5 shrink-0" size={16} />
            )}
            <div>
              <p className="font-semibold text-sm">
                {user?.verificationStatus === 'pending'
                  ? 'Identity verification under review'
                  : 'Verify your identity to unlock posting & deposits'}
              </p>
              <p className="text-xs opacity-85 mt-0.5">
                {user?.verificationStatus === 'pending'
                  ? 'Your document has been submitted. You can still browse and complete tasks while waiting.'
                  : 'Upload a government-issued ID once to post microtasks and deposit funds.'}
              </p>
            </div>
          </div>
          {user?.verificationStatus !== 'pending' && (
            <Link to="/verify" className="btn btn-secondary btn-sm shrink-0">
              Verify Now <FaArrowRight size={11} />
            </Link>
          )}
        </div>
      )}

      {/* KPI Row */}
      {loading ? (
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card p-5 space-y-3">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-8 w-32" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Link to="/wallet" className="card card-hover p-5 group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Wallet Balance
              </span>
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary-soft text-primary">
                <FaWallet size={13} />
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground num font-mono">
              {formatRs(data.walletBalance)}
            </p>
            <p className="text-xs text-muted mt-2 flex items-center gap-1 group-hover:text-primary transition">
              Manage funds <FaArrowRight size={10} />
            </p>
          </Link>

          <Link to="/my-tasks" className="card card-hover p-5 group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Tasks Enrolled
              </span>
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-surface-2 text-foreground border border-border">
                <FaClipboardCheck size={13} />
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground num font-mono">
              {data.enrolledTasks.length}
            </p>
            <p className="text-xs text-muted mt-2 flex items-center gap-1 group-hover:text-primary transition">
              View submissions <FaArrowRight size={10} />
            </p>
          </Link>

          <Link to="/my-tasks" className="card card-hover p-5 group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Tasks Posted
              </span>
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-surface-2 text-foreground border border-border">
                <FaTasks size={13} />
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground num font-mono">
              {data.postedTasks.length}
            </p>
            <p className="text-xs text-muted mt-2 flex items-center gap-1 group-hover:text-primary transition">
              Review work <FaArrowRight size={10} />
            </p>
          </Link>
        </div>
      )}

      {/* Two-column activity panels */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="section-title text-base">Recent Tasks</h2>
            <Link to="/my-tasks" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground mb-1">No task activity yet</p>
              <p className="text-xs text-muted mb-4">
                Enroll in an open microtask or post one for the community.
              </p>
              <Link to="/tasks" className="btn btn-primary btn-sm">
                Browse Open Tasks
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentTasks.map((task) => (
                <Link
                  key={`${task._relation}-${task._id}`}
                  to={`/tasks/${task._id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-2/60 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground truncate">
                        {task.title}
                      </span>
                      <span className="badge badge-neutral shrink-0">{task._relation}</span>
                    </div>
                    <p className="text-xs text-muted mt-0.5 capitalize">
                      Status: {task.status} · {formatDate(task.deadline)}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-primary num shrink-0">
                    {formatRs(task.reward)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent Wallet Activity */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="section-title text-base">Recent Wallet Activity</h2>
            <Link to="/wallet" className="text-xs font-semibold text-primary hover:underline">
              Open wallet
            </Link>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground mb-1">No transactions yet</p>
              <p className="text-xs text-muted">
                Earnings, deposits, and escrow entries will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentTransactions.map((tx) => {
                const isCredit = ['deposit', 'earning'].includes(tx.type);
                return (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground capitalize">
                          {tx.type.replace('_', ' ')}
                        </span>
                        <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>
                          {tx.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted truncate mt-0.5">
                        {tx.remarks || formatDate(tx.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold num shrink-0 ${
                        isCredit ? 'text-success' : 'text-foreground'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatRs(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
