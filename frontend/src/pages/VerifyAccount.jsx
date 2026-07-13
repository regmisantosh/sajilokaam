import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

const VerifyAccount = () => {
  const { user, refreshUser } = useAuth();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      return toast.error('Please select a document to upload');
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('document', file);

      await api.post('/auth/verify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Verification document submitted!');
      await refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  if (user?.isVerified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="alert alert-brand p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">Account Verified</h2>
          <p>Your account has been verified. You can post tasks.</p>
        </div>
      </div>
    );
  }

  if (user?.verificationStatus === 'pending') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="alert alert-warning p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">Verification Pending</h2>
          <p>Your verification document is under review. Please wait for admin approval.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="page-title mb-6">Verify Your Account</h1>

      {user?.verificationStatus === 'rejected' && (
        <div className="alert alert-danger mb-6">
          Your previous verification was rejected. Please submit a new document.
        </div>
      )}

      <div className="card p-8">
        <p className="text-muted mb-6">
          Upload a government-issued ID (citizenship, passport, or driving license) to verify your account.
          Verified accounts can post tasks on the platform.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Upload Document</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-soft file:text-primary-soft-foreground file:font-medium hover:file:opacity-80 file:cursor-pointer"
              accept="image/*,.pdf"
              required
            />
            <p className="text-xs text-muted mt-1">Accepted: JPG, PNG, PDF (max 5MB)</p>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Uploading...' : 'Submit for Verification'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VerifyAccount;
