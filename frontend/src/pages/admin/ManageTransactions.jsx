import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const txBadge = { approved: 'badge-success', rejected: 'badge-danger', pending: 'badge-warning' };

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
      <h1 className="page-title mb-6">Manage Transactions</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {['pending', 'approved', 'rejected', 'all'].map((f) => (
          <button key={f} onClick={() => { if (f !== filter) { setLoading(true); setFilter(f); } }} className={`tab ${filter === f ? 'tab-active' : ''}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="spinner h-12 w-12" />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2">
              <tr className="text-left text-muted">
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Remarks</th>
                <th className="px-4 py-3 font-medium">Proof</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-10 text-center text-muted">No transactions found</td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx._id} className="border-t border-border hover:bg-surface-2/60 transition">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-foreground">{tx.user?.name}</p>
                        <p className="text-xs text-muted">{tx.user?.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-foreground">{tx.type.replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-medium text-foreground">Rs. {tx.amount}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>{tx.status}</span>
                    </td>
                    <td className="px-4 py-3 text-muted max-w-[200px] truncate">{tx.remarks}</td>
                    <td className="px-4 py-3">
                      {tx.proofImage ? (
                        <a href={tx.proofImage} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                          View
                        </a>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted">{new Date(tx.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {tx.status === 'pending' && (
                        <div className="flex gap-2">
                          <button onClick={() => handleAction(tx._id, 'approve')} className="btn btn-primary btn-sm">
                            Approve
                          </button>
                          <button onClick={() => handleAction(tx._id, 'reject')} className="btn btn-danger btn-sm">
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ManageTransactions;
