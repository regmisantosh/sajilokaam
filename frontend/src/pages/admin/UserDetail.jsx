import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminNav from '../../components/AdminNav';
import { formatRs, formatDate, getInitials } from '../../utils/format';
import { FaArrowLeft, FaSearch } from 'react-icons/fa';

const TYPES = [
  ['all', 'All'],
  ['earning', 'Earning'],
  ['deposit', 'Deposit'],
  ['withdrawal', 'Withdrawal'],
  ['task_payment', 'Task Payment'],
];

const txBadge = {
  approved: 'badge-success',
  rejected: 'badge-danger',
  pending: 'badge-warning',
};

const UserDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data: resData } = await api.get(`/admin/users/${id}`, {
          params: { type, search, page, limit: 10 },
        });
        if (!cancelled) setData(resData);
      } catch (error) {
        if (!cancelled) toast.error(error.response?.data?.message || 'Failed to load user');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, type, search, page]);

  const user = data?.user;
  const transactions = data?.transactions || [];
  const pages = data?.pages || 1;

  return (
    <div className="page">
      <AdminNav />

      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground transition mb-4"
      >
        <FaArrowLeft size={10} /> Back to Users
      </Link>

      {user && (
        <div className="card p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="grid place-items-center w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold shrink-0">
                {getInitials(user.name)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
                  <span
                    className={`badge ${
                      user.isVerified
                        ? 'badge-success'
                        : user.verificationStatus === 'pending'
                        ? 'badge-warning'
                        : 'badge-neutral'
                    }`}
                  >
                    {user.isVerified ? 'Verified' : user.verificationStatus}
                  </span>
                </div>
                <p className="text-xs text-muted mt-0.5">
                  {user.email}
                  {user.phone ? ` · ${user.phone}` : ''}
                  {' · '}Role: <span className="capitalize">{user.role}</span>
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-muted uppercase tracking-wider font-semibold">Balance</p>
              <p className="text-2xl font-bold text-primary font-mono num">
                {formatRs(user.walletBalance)}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="tabs overflow-x-auto">
          {TYPES.map(([value, label]) => (
            <button
              key={value}
              onClick={() => {
                setType(value);
                setPage(1);
              }}
              className={`tab whitespace-nowrap ${type === value ? 'tab-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative md:w-64">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search remarks..."
            className="input pl-8 py-2 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Remarks</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-10 text-muted">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="capitalize font-medium text-foreground whitespace-nowrap">
                          {tx.type.replace('_', ' ')}
                        </td>
                        <td className="text-muted max-w-[300px] truncate">{tx.remarks || '—'}</td>
                        <td>
                          <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>
                            {tx.status}
                          </span>
                        </td>
                        <td className="text-muted text-xs whitespace-nowrap">
                          {formatDate(tx.createdAt)}
                        </td>
                        <td className="text-right font-mono font-semibold text-foreground num whitespace-nowrap">
                          {formatRs(tx.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="btn btn-secondary btn-sm"
            >
              Previous
            </button>
            <span className="text-xs text-muted font-mono num">
              Page {page} of {pages}
            </span>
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
