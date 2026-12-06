import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FaEye, FaEyeSlash, FaCheckCircle, FaClock, FaShieldAlt } from 'react-icons/fa';
import { formatRs, getInitials } from '../utils/format';

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refreshUser().catch(() => {});
  }, [refreshUser]);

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
    <div className="page">
      <div className="mb-8">
        <p className="eyebrow mb-1">Account</p>
        <h1 className="page-title">Profile &amp; Security</h1>
        <p className="text-sm text-muted mt-1">
          View your verified identity details and manage your login password.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Account Details Card */}
        <div className="lg:col-span-5 card p-6">
          <div className="flex items-center gap-3.5 pb-5 border-b border-border">
            <div className="grid place-items-center w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold text-base shrink-0">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground truncate">{user?.name || '—'}</h2>
              <p className="text-xs text-muted truncate">{user?.email || '—'}</p>
            </div>
          </div>

          <dl className="py-5 space-y-3.5 text-sm border-b border-border">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted text-xs">Phone</dt>
              <dd className="font-mono font-medium text-foreground num">{user?.phone || '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted text-xs">Wallet Balance</dt>
              <dd className="font-mono font-semibold text-primary num">
                {formatRs(user?.walletBalance ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted text-xs">Verification</dt>
              <dd>
                {user?.isVerified ? (
                  <span className="badge badge-success">
                    <FaCheckCircle size={10} /> Verified
                  </span>
                ) : user?.verificationStatus === 'pending' ? (
                  <span className="badge badge-warning">
                    <FaClock size={10} /> Pending Review
                  </span>
                ) : (
                  <span className="badge badge-neutral">Unverified</span>
                )}
              </dd>
            </div>
          </dl>

          {!user?.isVerified && user?.verificationStatus !== 'pending' && (
            <div className="pt-5">
              <Link to="/verify" className="btn btn-primary btn-sm w-full">
                <FaShieldAlt size={12} /> Verify Account
              </Link>
            </div>
          )}
        </div>

        {/* Password Change Card */}
        <div className="lg:col-span-7 card p-6 sm:p-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="section-title">Change Password</h2>
              <p className="text-xs text-muted mt-0.5">
                Legal name, email, and phone are locked to match KYC payout checks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="btn btn-ghost btn-sm"
            >
              {showPasswords ? <FaEyeSlash size={13} /> : <FaEye size={13} />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="prof-curr" className="label">Current Password</label>
              <input
                id="prof-curr"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input"
                placeholder="Enter current password"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-new" className="label">New Password</label>
                <input
                  id="prof-new"
                  type={showPasswords ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <label htmlFor="prof-confirm" className="label">Confirm New Password</label>
                <input
                  id="prof-confirm"
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
