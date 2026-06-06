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
        <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-green-700 mb-2">Account Verified</h2>
          <p className="text-green-600">Your account has been verified. You can post tasks.</p>
        </div>
      </div>
    );
  }

  if (user?.verificationStatus === 'pending') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-yellow-700 mb-2">Verification Pending</h2>
          <p className="text-yellow-600">Your verification document is under review. Please wait for admin approval.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Verify Your Account</h1>

      {user?.verificationStatus === 'rejected' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-700">Your previous verification was rejected. Please submit a new document.</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-8">
        <p className="text-gray-600 mb-6">
          Upload a government-issued ID (citizenship, passport, or driving license) to verify your account.
          Verified accounts can post tasks on the platform.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload Document</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              accept="image/*,.pdf"
              required
            />
            <p className="text-xs text-gray-400 mt-1">Accepted: JPG, PNG, PDF (max 5MB)</p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 rounded-md hover:bg-indigo-700 transition disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Submit for Verification'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VerifyAccount;
