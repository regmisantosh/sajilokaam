import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { FaWallet, FaTasks, FaClipboardCheck, FaExclamationTriangle } from 'react-icons/fa';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ postedTasks: 0, enrolledTasks: 0, walletBalance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [posted, enrolled, wallet] = await Promise.all([
          api.get('/tasks/my-posted'),
          api.get('/tasks/my-enrolled'),
          api.get('/wallet'),
        ]);
        setStats({
          postedTasks: posted.data.length,
          enrolledTasks: enrolled.data.length,
          walletBalance: wallet.data.balance,
        });
      } catch (error) {
        console.error('Failed to fetch stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome back, {user?.name}!</h1>

      {!user?.isVerified && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex items-center gap-3">
          <FaExclamationTriangle className="text-yellow-500 text-xl" />
          <div>
            <p className="text-yellow-800 font-medium">Account not verified</p>
            <p className="text-yellow-600 text-sm">
              Verify your account to post tasks.{' '}
              <Link to="/verify" className="underline font-medium">Verify Now</Link>
            </p>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6 mb-8 mt-6">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-indigo-500">
          <div className="flex items-center gap-3">
            <FaWallet className="text-3xl text-indigo-500" />
            <div>
              <p className="text-sm text-gray-500">Wallet Balance</p>
              <p className="text-2xl font-bold text-gray-800">Rs. {stats.walletBalance}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
          <div className="flex items-center gap-3">
            <FaTasks className="text-3xl text-green-500" />
            <div>
              <p className="text-sm text-gray-500">Tasks Posted</p>
              <p className="text-2xl font-bold text-gray-800">{stats.postedTasks}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
          <div className="flex items-center gap-3">
            <FaClipboardCheck className="text-3xl text-purple-500" />
            <div>
              <p className="text-sm text-gray-500">Tasks Enrolled</p>
              <p className="text-2xl font-bold text-gray-800">{stats.enrolledTasks}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Link
          to="/tasks"
          className="bg-indigo-50 hover:bg-indigo-100 rounded-lg p-6 text-center transition border border-indigo-200"
        >
          <h3 className="text-lg font-semibold text-indigo-700">Browse Tasks</h3>
          <p className="text-sm text-indigo-500 mt-1">Find tasks and start earning</p>
        </Link>
        <Link
          to="/post-task"
          className="bg-green-50 hover:bg-green-100 rounded-lg p-6 text-center transition border border-green-200"
        >
          <h3 className="text-lg font-semibold text-green-700">Post a Task</h3>
          <p className="text-sm text-green-500 mt-1">Get work done by the community</p>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
