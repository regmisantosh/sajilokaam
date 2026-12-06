import { useState, useEffect, useCallback, Fragment } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminNav from '../../components/AdminNav';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatRs, formatCategory } from '../../utils/format';
import { FaSearch, FaExternalLinkAlt, FaChevronDown, FaChevronRight } from 'react-icons/fa';

const subBadge = {
  approved: 'badge-success',
  rejected: 'badge-danger',
  pending: 'badge-warning',
};

const taskBadge = {
  open: 'badge-success',
  closed: 'badge-warning',
  completed: 'badge-brand',
  expired: 'badge-danger',
  cancelled: 'badge-danger',
};

const ManageTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [closingTaskId, setClosingTaskId] = useState(null);
  const [closingBusy, setClosingBusy] = useState(false);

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

  const confirmCloseTask = async () => {
    if (!closingTaskId) return;
    setClosingBusy(true);
    try {
      await api.post(`/admin/tasks/${closingTaskId}/close`);
      toast.success('Task closed and unused escrow refunded');
      setClosingTaskId(null);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to close task');
    } finally {
      setClosingBusy(false);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        t.title?.toLowerCase().includes(q) ||
        t.postedBy?.name?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statuses = ['all', 'open', 'closed', 'completed', 'expired', 'cancelled'];

  return (
    <div className="page">
      <div className="mb-6">
        <p className="eyebrow mb-1">Administration</p>
        <h1 className="page-title">Manage Tasks</h1>
        <p className="text-sm text-muted mt-1">
          Expand any task row to inspect enrolled workers, proof submissions, and statuses.
        </p>
      </div>

      <AdminNav />

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center mb-5">
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-foreground text-background'
                  : 'bg-surface border border-border text-muted hover:text-foreground'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or poster..."
            className="input pl-8 py-2 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-6 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Posted By</th>
                  <th>Category</th>
                  <th className="text-right">Reward</th>
                  <th>Workers</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-10 text-muted">
                      No matching tasks found.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const isExpanded = expandedId === task._id;
                    return (
                      <Fragment key={task._id}>
                        <tr>
                          <td className="font-medium">
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : task._id)}
                              className="inline-flex items-center gap-2 text-left text-foreground hover:text-primary transition cursor-pointer"
                            >
                              {isExpanded ? (
                                <FaChevronDown size={10} className="text-muted shrink-0" />
                              ) : (
                                <FaChevronRight size={10} className="text-muted shrink-0" />
                              )}
                              <span className="line-clamp-1">{task.title}</span>
                            </button>
                          </td>
                          <td>
                            {task.postedBy ? (
                              <Link
                                to={`/admin/users/${task.postedBy._id}`}
                                className="text-primary hover:underline font-medium"
                              >
                                {task.postedBy.name}
                              </Link>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className="text-xs text-muted">{formatCategory(task.category)}</td>
                          <td className="text-right font-mono font-semibold text-primary num whitespace-nowrap">
                            {formatRs(task.reward)}
                          </td>
                          <td className="font-mono text-xs text-foreground num">
                            {task.enrolledUsers?.length || 0} / {task.maxWorkers}
                          </td>
                          <td>
                            <span className={`badge capitalize ${taskBadge[task.status] || 'badge-neutral'}`}>
                              {task.status}
                            </span>
                          </td>
                          <td className="text-right">
                            {['open', 'closed'].includes(task.status) ? (
                              <button
                                onClick={() => setClosingTaskId(task._id)}
                                className="btn btn-danger-soft btn-sm"
                              >
                                Close
                              </button>
                            ) : (
                              <span className="text-muted text-xs">—</span>
                            )}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-surface-2/60 hover:bg-surface-2/60">
                            <td colSpan="7" className="px-6 py-5">
                              <p className="text-sm text-foreground whitespace-pre-wrap mb-4 leading-relaxed">
                                <span className="font-semibold text-xs uppercase tracking-wider text-muted block mb-1">
                                  Description
                                </span>
                                {task.description}
                              </p>

                              <div className="flex flex-wrap gap-2 mb-4">
                                <span className="badge badge-neutral num">
                                  Enrolled: {task.enrolledUsers?.length || 0}
                                </span>
                                <span className="badge badge-neutral num">
                                  Not submitted:{' '}
                                  {Math.max(
                                    0,
                                    (task.enrolledUsers?.length || 0) - (task.submissions?.length || 0)
                                  )}
                                </span>
                                <span className="badge badge-warning num">
                                  Pending:{' '}
                                  {task.submissions?.filter((s) => s.status === 'pending').length || 0}
                                </span>
                                <span className="badge badge-success num">
                                  Approved:{' '}
                                  {task.submissions?.filter((s) => s.status === 'approved').length || 0}
                                </span>
                                <span className="badge badge-danger num">
                                  Rejected:{' '}
                                  {task.submissions?.filter((s) => s.status === 'rejected').length || 0}
                                </span>
                              </div>

                              <div className="mb-4 text-xs">
                                <span className="font-semibold uppercase tracking-wider text-muted mr-2">
                                  Enrolled:
                                </span>
                                {task.enrolledUsers?.length ? (
                                  <span className="inline-flex flex-wrap gap-1.5">
                                    {task.enrolledUsers.map((u) => (
                                      <Link
                                        key={u._id}
                                        to={`/admin/users/${u._id}`}
                                        className="badge badge-brand hover:opacity-80"
                                      >
                                        {u.name}
                                      </Link>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-muted">No one enrolled yet</span>
                                )}
                              </div>

                              <div>
                                <p className="font-semibold text-xs uppercase tracking-wider text-muted mb-2">
                                  Submissions ({task.submissions?.length || 0})
                                </p>
                                {task.submissions?.length ? (
                                  <div className="space-y-2">
                                    {task.submissions.map((s) => (
                                      <div
                                        key={s._id}
                                        className="bg-surface border border-border rounded-xl p-3.5 text-sm"
                                      >
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                          {s.user ? (
                                            <Link
                                              to={`/admin/users/${s.user._id}`}
                                              className="font-semibold text-primary hover:underline"
                                            >
                                              {s.user.name}
                                            </Link>
                                          ) : (
                                            <span className="font-semibold text-foreground">Unknown</span>
                                          )}
                                          <span
                                            className={`badge capitalize ${
                                              subBadge[s.status] || 'badge-neutral'
                                            }`}
                                          >
                                            {s.status}
                                          </span>
                                        </div>
                                        {s.proofText && (
                                          <p className="text-foreground/90 whitespace-pre-wrap text-xs leading-relaxed">
                                            {s.proofText}
                                          </p>
                                        )}
                                        {s.proofImage && (
                                          <a
                                            href={
                                              /^https?:\/\//.test(s.proofImage)
                                                ? s.proofImage
                                                : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${s.proofImage}`
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-2"
                                          >
                                            View upload <FaExternalLinkAlt size={9} />
                                          </a>
                                        )}
                                        {s.reviewNote && (
                                          <p className="text-xs text-muted mt-1.5">
                                            <span className="font-semibold text-foreground">Review note:</span>{' '}
                                            {s.reviewNote}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-muted text-xs">No submissions yet</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(closingTaskId)}
        title="Close this task?"
        description="Unused escrow for unsubmitted slots will be refunded to the poster's wallet and no new workers can enroll."
        confirmLabel="Close Task"
        variant="danger"
        loading={closingBusy}
        onConfirm={confirmCloseTask}
        onCancel={() => setClosingTaskId(null)}
      />
    </div>
  );
};

export default ManageTasks;
