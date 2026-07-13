import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TYPES = [
  ['all', 'All'],
  ['earning', 'Earning'],
  ['deposit', 'Deposit'],
  ['withdrawal', 'Withdrawal'],
  ['task_payment', 'Task Payment'],
];

const txBadge = { approved: 'badge-success', rejected: 'badge-danger', pending: 'badge-warning' };

const UserDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Debounced fetch: refetches when filter/search/page change.
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/admin/users/${id}`, {
          params: { type, search, page, limit: 10 },
        });
        setData(data);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to load user');
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [id, type, search, page]);

  const user = data?.user;
  const transactions = data?.transactions || [];
  const pages = data?.pages || 1;

  return (
    <div className="page">
      <Link to="/admin/users" className="text-sm text-primary hover:underline">&larr; Back to users</Link>

      {user && (
        <div className="card p-6 my-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
              <p className="text-muted">{user.email}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted capitalize">Role: {user.role}</p>
              <p className="text-sm text-muted">
                {user.isVerified ? 'Verified' : user.verificationStatus}
              </p>
              <p className="text-lg font-semibold text-foreground">Rs. {user.walletBalance}</p>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold text-foreground mb-4">Transactions</h2>

      <div className="flex flex-wrap gap-2 mb-4 items-center">
        {TYPES.map(([value, label]) => (
          <button
            key={value}
            onClick={() => { setType(value); setPage(1); }}
            className={`tab ${type === value ? 'tab-active' : ''}`}
          >
            {label}
          </button>
        ))}
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search remarks..."
          className="input ml-auto md:w-56"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="spinner h-12 w-12" />
        </div>
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-2">
                <tr className="text-left text-muted">
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Remarks</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-10 text-center text-muted">No transactions found</td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id} className="border-t border-border hover:bg-surface-2/60 transition">
                      <td className="px-4 py-3 capitalize text-foreground">{tx.type.replace('_', ' ')}</td>
                      <td className="px-4 py-3 font-medium text-foreground">Rs. {tx.amount}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>{tx.status}</span>
                      </td>
                      <td className="px-4 py-3 text-muted max-w-[280px] truncate">{tx.remarks}</td>
                      <td className="px-4 py-3 text-muted">{new Date(tx.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="btn btn-secondary btn-sm"
            >
              Previous
            </button>
            <span className="text-sm text-muted">Page {page} of {pages}</span>
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page >= pages}
              className="btn btn-secondary btn-sm"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default UserDetail;
