import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminNav from '../../components/AdminNav';
import { formatRs } from '../../utils/format';
import { FaSearch, FaExternalLinkAlt } from 'react-icons/fa';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'verified' | 'unverified'

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data } = await api.get('/admin/users');
        if (!cancelled) setUsers(data);
      } catch {
        if (!cancelled) toast.error('Failed to load users');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleVerify = async (userId, action) => {
    try {
      await api.put(`/admin/users/${userId}/verify`, { action });
      toast.success(`User ${action}d successfully`);
      fetchUsers();
    } catch {
      toast.error('Action failed');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (filter === 'pending' && u.verificationStatus !== 'pending') return false;
    if (filter === 'verified' && !u.isVerified) return false;
    if (filter === 'unverified' && u.isVerified) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterOptions = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending Review' },
    { key: 'verified', label: 'Verified' },
    { key: 'unverified', label: 'Unverified' },
  ];

  return (
    <div className="page">
      <div className="mb-6">
        <p className="eyebrow mb-1">Administration</p>
        <h1 className="page-title">Manage Users</h1>
        <p className="text-sm text-muted mt-1">
          Review identity documents, approve accounts, and inspect user balances.
        </p>
      </div>

      <AdminNav />

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center mb-5">
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setFilter(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filter === opt.key
                  ? 'bg-foreground text-background'
                  : 'bg-surface border border-border text-muted hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter name, email, phone..."
            className="input pl-8 py-2 text-xs"
          />
        </div>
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
                  <th>Role</th>
                  <th>Status</th>
                  <th>Document</th>
                  <th className="text-right">Balance</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-10 text-muted">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u._id}>
                      <td>
                        <Link
                          to={`/admin/users/${u._id}`}
                          className="font-semibold text-foreground hover:text-primary transition"
                        >
                          {u.name}
                        </Link>
                        <p className="text-xs text-muted">{u.email}</p>
                      </td>
                      <td className="capitalize text-xs font-medium text-muted">{u.role}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.isVerified
                              ? 'badge-success'
                              : u.verificationStatus === 'pending'
                              ? 'badge-warning'
                              : u.verificationStatus === 'rejected'
                              ? 'badge-danger'
                              : 'badge-neutral'
                          }`}
                        >
                          {u.isVerified ? 'Verified' : u.verificationStatus}
                        </span>
                      </td>
                      <td>
                        {u.verificationDoc ? (
                          <a
                            href={
                              /^https?:\/\//.test(u.verificationDoc)
                                ? u.verificationDoc
                                : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${u.verificationDoc}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            View ID <FaExternalLinkAlt size={9} />
                          </a>
                        ) : (
                          <span className="text-muted text-xs">—</span>
                        )}
                      </td>
                      <td className="text-right font-mono font-medium text-foreground num whitespace-nowrap">
                        {formatRs(u.walletBalance)}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          {!u.isVerified && (
                            <button
                              onClick={() => handleVerify(u._id, 'approve')}
                              className="btn btn-primary btn-sm"
                            >
                              {u.verificationStatus === 'pending' ? 'Approve' : 'Verify'}
                            </button>
                          )}
                          {(u.verificationStatus === 'pending' || u.isVerified) && (
                            <button
                              onClick={() => handleVerify(u._id, 'reject')}
                              className="btn btn-danger-soft btn-sm"
                            >
                              {u.isVerified ? 'Revoke' : 'Reject'}
                            </button>
                          )}
                        </div>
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

export default ManageUsers;
