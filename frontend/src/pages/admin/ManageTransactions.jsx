import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminNav from '../../components/AdminNav';
import { formatRs, formatDate } from '../../utils/format';
import { FaExternalLinkAlt } from 'react-icons/fa';

const txBadge = {
  approved: 'badge-success',
  rejected: 'badge-danger',
  pending: 'badge-warning',
};

const ManageTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const { data } = await api.get('/admin/transactions', { params });
      setTransactions(data);
    } catch {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const params = filter !== 'all' ? { status: filter } : {};
        const { data } = await api.get('/admin/transactions', { params });
        if (!cancelled) setTransactions(data);
      } catch {
        if (!cancelled) toast.error('Failed to load transactions');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const handleAction = async (txId, action) => {
    try {
      await api.put(`/admin/transactions/${txId}`, { action });
      toast.success(`Transaction ${action}d`);
      fetchTransactions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="page">
      <div className="mb-6">
        <p className="eyebrow mb-1">Administration</p>
        <h1 className="page-title">Manage Transactions</h1>
        <p className="text-sm text-muted mt-1">
          Verify deposit proofs and process withdrawal requests.
        </p>
      </div>

      <AdminNav />

      <div className="tabs mb-6">
        {['pending', 'approved', 'rejected', 'all'].map((f) => (
          <button
            key={f}
            onClick={() => {
              if (f !== filter) {
                setLoading(true);
                setFilter(f);
              }
            }}
            className={`tab capitalize ${filter === f ? 'tab-active' : ''}`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Type</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Proof</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-10 text-muted">
                      No {filter !== 'all' ? filter : ''} transactions found.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td>
                        {tx.user ? (
                          <Link
                            to={`/admin/users/${tx.user._id}`}
                            className="font-semibold text-foreground hover:text-primary transition"
                          >
                            {tx.user.name}
                          </Link>
                        ) : (
                          <span className="text-muted">Deleted User</span>
                        )}
                        <p className="text-xs text-muted">{tx.user?.email}</p>
                      </td>
                      <td className="capitalize font-medium text-foreground whitespace-nowrap">
                        {tx.type.replace('_', ' ')}
                      </td>
                      <td className="text-right font-mono font-semibold text-foreground num whitespace-nowrap">
                        {formatRs(tx.amount)}
                      </td>
                      <td>
                        <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="text-muted max-w-[200px] truncate text-xs">{tx.remarks || '—'}</td>
                      <td>
                        {tx.proofImage ? (
                          <a
                            href={tx.proofImage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            View <FaExternalLinkAlt size={9} />
                          </a>
                        ) : (
                          <span className="text-muted text-xs">—</span>
                        )}
                      </td>
                      <td className="text-muted text-xs whitespace-nowrap">
                        {formatDate(tx.createdAt)}
                      </td>
                      <td>
                        {tx.status === 'pending' ? (
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleAction(tx._id, 'approve')}
                              className="btn btn-primary btn-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(tx._id, 'reject')}
                              className="btn btn-danger-soft btn-sm"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div className="text-right text-xs text-muted">—</div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageTransactions;
