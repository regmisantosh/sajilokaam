import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Pull the latest profile (e.g. admin-side verification changes) so it shows without re-login.
  useEffect(() => {
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      return toast.error('New password must be at least 6 characters');
    }
    if (password !== confirmPassword) {
      return toast.error('New passwords do not match');
    }

    setLoading(true);
    try {
      await api.put('/auth/profile', { currentPassword, password });
      toast.success('Password updated!');
      setCurrentPassword('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="page-title mb-6">My Profile</h1>

      <div className="card p-8">
        {/* Account details (read-only) */}
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 mb-6">
          <div>
            <dt className="text-sm text-muted">Full Name</dt>
            <dd className="font-medium text-foreground">{user?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd className="font-medium text-foreground break-all">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Phone</dt>
            <dd className="font-medium text-foreground">{user?.phone || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Wallet Balance</dt>
            <dd className="font-medium text-primary">Rs. {user?.walletBalance ?? 0}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Verification Status</dt>
            <dd className={`font-semibold ${user?.isVerified ? 'text-success' : 'text-warning'}`}>
              {user?.isVerified ? 'Verified' : 'Unverified'}
            </dd>
          </div>
        </dl>

        {!user?.isVerified && user?.verificationStatus !== 'pending' && (
          <div className="mb-6">
            <Link to="/verify" className="btn btn-primary btn-sm">Verify Now</Link>
          </div>
        )}

        {/* Password is the only editable field */}
        <form onSubmit={handleSubmit} className="space-y-5 border-t border-border pt-6">
          <h2 className="section-title">Change Password</h2>
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input"
              placeholder="Enter current password"
              required
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input"
              placeholder="Re-enter new password"
              minLength={6}
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
