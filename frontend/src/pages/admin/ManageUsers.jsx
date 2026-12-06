import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title mb-6">Manage Users</h1>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface-2">
            <tr className="text-left text-muted">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Verified</th>
              <th className="px-4 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Balance</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-t border-border hover:bg-surface-2/60 transition">
                <td className="px-4 py-3 font-medium">
                  <Link to={`/admin/users/${u._id}`} className="text-primary hover:underline">
                    {u.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">{u.email}</td>
                <td className="px-4 py-3 capitalize text-foreground">{u.role}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${
                    u.isVerified ? 'badge-success' :
                    u.verificationStatus === 'pending' ? 'badge-warning' : 'badge-neutral'
                  }`}>
                    {u.isVerified ? 'Verified' : u.verificationStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.verificationDoc ? (
                    <a
                      href={
                        /^https?:\/\//.test(u.verificationDoc)
                          ? u.verificationDoc
                          : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${u.verificationDoc}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      View
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-foreground">Rs. {u.walletBalance}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {!u.isVerified && (
                      <button onClick={() => handleVerify(u._id, 'approve')} className="btn btn-primary btn-sm">
                        {u.verificationStatus === 'pending' ? 'Approve' : 'Verify'}
                      </button>
                    )}
                    {(u.verificationStatus === 'pending' || u.isVerified) && (
                      <button onClick={() => handleVerify(u._id, 'reject')} className="btn btn-danger btn-sm">
                        {u.isVerified ? 'Revoke' : 'Reject'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageUsers;
