import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { FaUsers, FaTasks, FaMoneyBillWave, FaUserCheck } from 'react-icons/fa';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/admin/stats');
        setStats(data);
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
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Admin Dashboard</h1>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
          <div className="flex items-center gap-3">
            <FaUsers className="text-3xl text-blue-500" />
            <div>
              <p className="text-sm text-gray-500">Total Users</p>
              <p className="text-2xl font-bold">{stats?.totalUsers}</p>
              <p className="text-xs text-gray-400">{stats?.verifiedUsers} verified</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
          <div className="flex items-center gap-3">
            <FaTasks className="text-3xl text-green-500" />
            <div>
              <p className="text-sm text-gray-500">Total Tasks</p>
              <p className="text-2xl font-bold">{stats?.totalTasks}</p>
              <p className="text-xs text-gray-400">{stats?.openTasks} open</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
          <div className="flex items-center gap-3">
            <FaMoneyBillWave className="text-3xl text-yellow-500" />
            <div>
              <p className="text-sm text-gray-500">Pending Transactions</p>
              <p className="text-2xl font-bold">{stats?.pendingTransactions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
          <div className="flex items-center gap-3">
            <FaUserCheck className="text-3xl text-purple-500" />
            <div>
              <p className="text-sm text-gray-500">Pending Verifications</p>
              <p className="text-2xl font-bold">{stats?.pendingVerifications}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Link to="/admin/users" className="bg-blue-50 hover:bg-blue-100 rounded-lg p-6 text-center transition border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-700">Manage Users</h3>
          <p className="text-sm text-blue-500 mt-1">View, verify, and manage users</p>
        </Link>
        <Link to="/admin/tasks" className="bg-green-50 hover:bg-green-100 rounded-lg p-6 text-center transition border border-green-200">
          <h3 className="text-lg font-semibold text-green-700">Manage Tasks</h3>
          <p className="text-sm text-green-500 mt-1">View and moderate tasks</p>
        </Link>
        <Link to="/admin/transactions" className="bg-yellow-50 hover:bg-yellow-100 rounded-lg p-6 text-center transition border border-yellow-200">
          <h3 className="text-lg font-semibold text-yellow-700">Manage Transactions</h3>
          <p className="text-sm text-yellow-500 mt-1">Approve deposits & withdrawals</p>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
