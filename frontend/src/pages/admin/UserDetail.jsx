import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TYPES = [
  ['all', 'All'],
  ['earning', 'Earning'],
  ['deposit', 'Deposit'],
  ['withdrawal', 'Withdrawal'],
  ['task_payment', 'Task Payment'],
];

const UserDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Debounced fetch: refetches when filter/search/page change.
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/admin/users/${id}`, {
          params: { type, search, page, limit: 10 },
        });
        setData(data);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to load user');
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [id, type, search, page]);

  const user = data?.user;
  const transactions = data?.transactions || [];
  const pages = data?.pages || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <Link to="/admin/users" className="text-sm text-indigo-600 hover:underline">&larr; Back to users</Link>

      {user && (
        <div className="bg-white rounded-lg shadow p-6 my-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{user.name}</h1>
              <p className="text-gray-500">{user.email}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 capitalize">Role: {user.role}</p>
              <p className="text-sm text-gray-500">
                {user.isVerified ? 'Verified' : user.verificationStatus}
              </p>
              <p className="text-lg font-semibold">Rs. {user.walletBalance}</p>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold text-gray-800 mb-4">Transactions</h2>

      <div className="flex flex-wrap gap-3 mb-4 items-center">
        {TYPES.map(([value, label]) => (
          <button
            key={value}
            onClick={() => { setType(value); setPage(1); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition ${
              type === value ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {label}
          </button>
        ))}
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search remarks..."
          className="ml-auto border border-gray-300 rounded-md px-3 py-2 text-sm"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-gray-500">
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Remarks</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-gray-500">No transactions found</td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id} className="border-t">
                      <td className="px-4 py-3 capitalize">{tx.type.replace('_', ' ')}</td>
                      <td className="px-4 py-3 font-medium">Rs. {tx.amount}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          tx.status === 'approved' ? 'bg-green-100 text-green-800' :
                          tx.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[280px] truncate">{tx.remarks}</td>
                      <td className="px-4 py-3 text-gray-400">{new Date(tx.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-4 py-2 rounded-md text-sm bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">Page {page} of {pages}</span>
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page >= pages}
              className="px-4 py-2 rounded-md text-sm bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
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
