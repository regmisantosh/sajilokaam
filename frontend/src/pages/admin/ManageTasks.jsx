import { useState, useEffect, useCallback, Fragment } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const subBadge = { approved: 'badge-success', rejected: 'badge-danger', pending: 'badge-warning' };

const ManageTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/tasks');
      setTasks(data);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data } = await api.get('/admin/tasks');
        if (!cancelled) setTasks(data);
      } catch {
        if (!cancelled) toast.error('Failed to load tasks');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleClose = async (taskId) => {
    if (!window.confirm('Close this task? Unused escrow is refunded to the poster and no new workers can enroll.')) return;
    try {
      await api.post(`/admin/tasks/${taskId}/close`);
      toast.success('Task closed');
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to close task');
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
      <h1 className="page-title mb-6">Manage Tasks</h1>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface-2">
            <tr className="text-left text-muted">
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Posted By</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Reward</th>
              <th className="px-4 py-3 font-medium">Workers</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <Fragment key={task._id}>
                <tr className="border-t border-border hover:bg-surface-2/60 transition">
                  <td className="px-4 py-3 font-medium">
                    <button
                      onClick={() => setExpandedId(expandedId === task._id ? null : task._id)}
                      className="text-left text-foreground hover:text-primary"
                    >
                      {expandedId === task._id ? '▾' : '▸'} {task.title}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {task.postedBy ? (
                      <Link to={`/admin/users/${task.postedBy._id}`} className="text-primary hover:underline">
                        {task.postedBy.name}
                      </Link>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 capitalize text-foreground">{task.category}</td>
                  <td className="px-4 py-3 text-primary font-medium">Rs. {task.reward}</td>
                  <td className="px-4 py-3 text-foreground">{task.enrolledUsers?.length} / {task.maxWorkers}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${
                      task.status === 'open' ? 'badge-success' :
                      task.status === 'closed' ? 'badge-warning' : 'badge-neutral'
                    }`}>
                      {task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {['open', 'closed'].includes(task.status) ? (
                      <button onClick={() => handleClose(task._id)} className="btn btn-danger btn-sm">
                        Close
                      </button>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
                {expandedId === task._id && (
                  <tr className="bg-surface-2 border-t border-border">
                    <td colSpan="7" className="px-4 py-4">
                      <p className="text-sm text-foreground whitespace-pre-wrap mb-3">
                        <span className="font-medium">Description: </span>
                        {task.description}
                      </p>
                      <div className="text-sm text-foreground">
                        <span className="font-medium">Enrolled ({task.enrolledUsers?.length || 0}): </span>
                        {task.enrolledUsers?.length ? (
                          <span className="inline-flex flex-wrap gap-2">
                            {task.enrolledUsers.map((u) => (
                              <Link key={u._id} to={`/admin/users/${u._id}`} className="badge badge-brand hover:opacity-80">
                                {u.name}
                              </Link>
                            ))}
                          </span>
                        ) : (
                          <span className="text-muted">No one enrolled yet</span>
                        )}
                      </div>

                      {/* Stage summary */}
                      <div className="flex flex-wrap gap-2 mt-3">
                        <span className="badge badge-neutral">Enrolled: {task.enrolledUsers?.length || 0}</span>
                        <span className="badge badge-neutral">
                          Not submitted: {Math.max(0, (task.enrolledUsers?.length || 0) - (task.submissions?.length || 0))}
                        </span>
                        <span className="badge badge-warning">
                          Pending: {task.submissions?.filter((s) => s.status === 'pending').length || 0}
                        </span>
                        <span className="badge badge-success">
                          Approved: {task.submissions?.filter((s) => s.status === 'approved').length || 0}
                        </span>
                        <span className="badge badge-danger">
                          Rejected: {task.submissions?.filter((s) => s.status === 'rejected').length || 0}
                        </span>
                      </div>

                      {/* Submissions */}
                      <div className="mt-3">
                        <p className="font-medium text-sm text-foreground mb-2">
                          Submissions ({task.submissions?.length || 0})
                        </p>
                        {task.submissions?.length ? (
                          <div className="space-y-2">
                            {task.submissions.map((s) => (
                              <div key={s._id} className="bg-surface border border-border rounded-lg p-3 text-sm">
                                <div className="flex items-center gap-2 mb-1">
                                  {s.user ? (
                                    <Link to={`/admin/users/${s.user._id}`} className="font-medium text-primary hover:underline">
                                      {s.user.name}
                                    </Link>
                                  ) : (
                                    <span className="font-medium text-foreground">Unknown</span>
                                  )}
                                  <span className={`badge ${subBadge[s.status] || 'badge-neutral'}`}>{s.status}</span>
                                </div>
                                {s.proofText && (
                                  <p className="text-foreground whitespace-pre-wrap">
                                    <span className="text-muted">Note: </span>{s.proofText}
                                  </p>
                                )}
                                {s.proofImage && (
                                  <a
                                    href={/^https?:\/\//.test(s.proofImage)
                                      ? s.proofImage
                                      : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${s.proofImage}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline"
                                  >
                                    View upload
                                  </a>
                                )}
                                {s.reviewNote && (
                                  <p className="text-muted mt-1">Review note: {s.reviewNote}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted text-sm">No submissions yet</span>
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
