import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';
import FileDropzone from '../components/FileDropzone';
import { FaCheckCircle, FaClock, FaShieldAlt } from 'react-icons/fa';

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
      <div className="page-narrow max-w-xl">
        <div className="card p-8 text-center">
          <div className="grid place-items-center w-12 h-12 rounded-full bg-success-soft text-success mx-auto mb-4">
            <FaCheckCircle size={22} />
          </div>
          <h1 className="text-xl font-bold text-foreground mb-2">Account Verified</h1>
          <p className="text-sm text-muted mb-6">
            Your identity has been verified. You can deposit funds and post tasks on SajiloKaam.
          </p>
          <Link to="/post-task" className="btn btn-primary btn-sm">
            Post a Task
          </Link>
        </div>
      </div>
    );
  }

  if (user?.verificationStatus === 'pending') {
    return (
      <div className="page-narrow max-w-xl">
        <div className="card p-8 text-center">
          <div className="grid place-items-center w-12 h-12 rounded-full bg-warning-soft text-warning-foreground mx-auto mb-4">
            <FaClock size={20} />
          </div>
          <h1 className="text-xl font-bold text-foreground mb-2">Verification Under Review</h1>
          <p className="text-sm text-muted mb-6">
            We have received your ID document. An admin will review it shortly — you can still browse and complete tasks in the meantime.
          </p>
          <Link to="/tasks" className="btn btn-secondary btn-sm">
            Browse Open Tasks
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow max-w-xl">
      <div className="mb-6">
        <p className="eyebrow mb-1">Identity Check</p>
        <h1 className="page-title">Verify Your Account</h1>
        <p className="text-sm text-muted mt-1">
          Verified accounts can deposit funds and publish microtasks.
        </p>
      </div>

      {user?.verificationStatus === 'rejected' && (
        <div className="alert alert-danger mb-5">
          Your previous verification document was rejected. Please upload a clear, readable photo or PDF of your ID.
        </div>
      )}

      <div className="card p-6 sm:p-8">
        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-2/70 border border-border mb-6 text-xs text-muted leading-relaxed">
          <FaShieldAlt className="text-primary mt-0.5 shrink-0" size={14} />
          <span>
            Upload a government-issued ID (Citizenship, Passport, or Driving License) matching your
            registered legal name (<strong>{user?.name}</strong>).
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Government ID Document</label>
            <FileDropzone file={file} onChange={setFile} required />
          </div>

          <button type="submit" disabled={loading || !file} className="btn btn-primary w-full">
            {loading ? 'Uploading...' : 'Submit for Verification'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VerifyAccount;
