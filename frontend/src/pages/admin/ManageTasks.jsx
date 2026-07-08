import { useState, useEffect, Fragment } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ManageTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data } = await api.get('/admin/tasks');
      setTasks(data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/admin/tasks/${taskId}`);
      toast.success('Task deleted');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Manage Tasks</h1>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-500">
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Posted By</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Reward</th>
              <th className="px-4 py-3">Workers</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <Fragment key={task._id}>
                <tr className="border-t">
                  <td className="px-4 py-3 font-medium">
                    <button
                      onClick={() => setExpandedId(expandedId === task._id ? null : task._id)}
                      className="text-left hover:text-indigo-600"
                    >
                      {expandedId === task._id ? '▾' : '▸'} {task.title}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {task.postedBy ? (
                      <Link to={`/admin/users/${task.postedBy._id}`} className="text-indigo-600 hover:underline">
                        {task.postedBy.name}
                      </Link>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 capitalize">{task.category}</td>
                  <td className="px-4 py-3 text-green-600">Rs. {task.reward}</td>
                  <td className="px-4 py-3">{task.enrolledUsers?.length} / {task.maxWorkers}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      task.status === 'open' ? 'bg-green-100 text-green-800' :
                      task.status === 'closed' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(task._id)}
                      className="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
                {expandedId === task._id && (
                  <tr className="bg-gray-50 border-t">
                    <td colSpan="7" className="px-4 py-4">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap mb-3">
                        <span className="font-medium">Description: </span>
                        {task.description}
                      </p>
                      <div className="text-sm text-gray-700">
                        <span className="font-medium">Enrolled ({task.enrolledUsers?.length || 0}): </span>
                        {task.enrolledUsers?.length ? (
                          <span className="inline-flex flex-wrap gap-2">
                            {task.enrolledUsers.map((u) => (
                              <Link
                                key={u._id}
                                to={`/admin/users/${u._id}`}
                                className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full hover:bg-indigo-200"
                              >
                                {u.name}
                              </Link>
                            ))}
                          </span>
                        ) : (
                          <span className="text-gray-400">No one enrolled yet</span>
                        )}
                      </div>

                      {/* Stage summary */}
                      <div className="flex flex-wrap gap-2 mt-3 text-xs">
                        <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">
                          Enrolled: {task.enrolledUsers?.length || 0}
                        </span>
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                          Not submitted: {Math.max(0, (task.enrolledUsers?.length || 0) - (task.submissions?.length || 0))}
                        </span>
                        <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                          Pending: {task.submissions?.filter((s) => s.status === 'pending').length || 0}
                        </span>
                        <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                          Approved: {task.submissions?.filter((s) => s.status === 'approved').length || 0}
                        </span>
                        <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                          Rejected: {task.submissions?.filter((s) => s.status === 'rejected').length || 0}
                        </span>
                      </div>

                      {/* Submissions */}
                      <div className="mt-3">
                        <p className="font-medium text-sm text-gray-700 mb-2">
                          Submissions ({task.submissions?.length || 0})
                        </p>
                        {task.submissions?.length ? (
                          <div className="space-y-2">
                            {task.submissions.map((s) => (
                              <div key={s._id} className="bg-white border border-gray-200 rounded p-3 text-sm">
                                <div className="flex items-center gap-2 mb-1">
                                  {s.user ? (
                                    <Link to={`/admin/users/${s.user._id}`} className="font-medium text-indigo-600 hover:underline">
                                      {s.user.name}
                                    </Link>
                                  ) : (
                                    <span className="font-medium">Unknown</span>
                                  )}
                                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                                    s.status === 'approved' ? 'bg-green-100 text-green-800' :
                                    s.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                    'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {s.status}
                                  </span>
                                </div>
                                {s.proofText && (
                                  <p className="text-gray-700 whitespace-pre-wrap">
                                    <span className="text-gray-500">Note: </span>{s.proofText}
                                  </p>
                                )}
                                {s.proofImage && (
                                  <a
                                    href={/^https?:\/\//.test(s.proofImage)
                                      ? s.proofImage
                                      : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${s.proofImage}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-indigo-600 hover:underline"
                                  >
                                    View upload
                                  </a>
                                )}
                                {s.reviewNote && (
                                  <p className="text-gray-500 mt-1">Review note: {s.reviewNote}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">No submissions yet</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageTasks;
