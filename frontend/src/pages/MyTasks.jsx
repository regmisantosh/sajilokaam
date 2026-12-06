import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { formatRs, formatDate, formatCategory } from '../utils/format';
import { FaPlus, FaArrowRight } from 'react-icons/fa';

const badgeConfig = {
  not_submitted: { label: 'Not Submitted', cls: 'badge-neutral' },
  pending: { label: 'Pending Review', cls: 'badge-warning' },
  approved: { label: 'Approved', cls: 'badge-success' },
  rejected: { label: 'Rejected', cls: 'badge-danger' },
};

const taskStatusBadge = {
  open: 'badge-success',
  closed: 'badge-warning',
  completed: 'badge-brand',
  expired: 'badge-danger',
  cancelled: 'badge-danger',
};

const MyTasks = () => {
  const [postedTasks, setPostedTasks] = useState([]);
  const [enrolledTasks, setEnrolledTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('enrolled');
  const [enrolledFilter, setEnrolledFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchTasks = async () => {
      try {
        const [posted, enrolled] = await Promise.all([
          api.get('/tasks/my-posted'),
          api.get('/tasks/my-enrolled'),
        ]);
        if (!cancelled) {
          setPostedTasks(posted.data);
          setEnrolledTasks(enrolled.data);
          if (enrolled.data.length === 0 && posted.data.length > 0) {
            setActiveTab('posted');
          }
        }
      } catch {
        console.error('Failed to fetch tasks');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTasks();
    return () => {
      cancelled = true;
    };
  }, []);

  const getSubmissionCategory = (task) => {
    if (!task.submissionStatus) return 'not_submitted';
    return task.submissionStatus.status;
  };

  const enrolledCounts = {
    all: enrolledTasks.length,
    not_submitted: enrolledTasks.filter((t) => getSubmissionCategory(t) === 'not_submitted').length,
    pending: enrolledTasks.filter((t) => getSubmissionCategory(t) === 'pending').length,
    approved: enrolledTasks.filter((t) => getSubmissionCategory(t) === 'approved').length,
    rejected: enrolledTasks.filter((t) => getSubmissionCategory(t) === 'rejected').length,
  };

  const filteredEnrolledTasks =
    enrolledFilter === 'all'
      ? enrolledTasks
      : enrolledTasks.filter((t) => getSubmissionCategory(t) === enrolledFilter);

  const tasks = activeTab === 'posted' ? postedTasks : filteredEnrolledTasks;

  const filterButtons = [
    { key: 'all', label: 'All' },
    { key: 'not_submitted', label: 'Not Submitted' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-1">Workspace</p>
          <h1 className="page-title">My Tasks</h1>
          <p className="text-sm text-muted mt-1">
            Manage work you have enrolled in and review submissions on tasks you posted.
          </p>
        </div>
        <Link to="/post-task" className="btn btn-primary btn-sm self-start sm:self-auto">
          <FaPlus size={11} /> Post Task
        </Link>
      </div>

      {/* Primary Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="tabs">
          <button
            onClick={() => setActiveTab('enrolled')}
            className={`tab ${activeTab === 'enrolled' ? 'tab-active' : ''}`}
          >
            Enrolled <span className="font-mono text-xs opacity-75 ml-1">{enrolledTasks.length}</span>
          </button>
          <button
            onClick={() => setActiveTab('posted')}
            className={`tab ${activeTab === 'posted' ? 'tab-active' : ''}`}
          >
            Posted <span className="font-mono text-xs opacity-75 ml-1">{postedTasks.length}</span>
          </button>
        </div>

        {/* Status Filter Pills for Enrolled */}
        {activeTab === 'enrolled' && enrolledTasks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                onClick={() => setEnrolledFilter(btn.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  enrolledFilter === btn.key
                    ? 'bg-foreground text-background'
                    : 'bg-surface border border-border text-muted hover:text-foreground'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono opacity-75">({enrolledCounts[btn.key]})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card p-5 space-y-2.5">
              <div className="skeleton h-5 w-1/3" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p className="text-base font-semibold text-foreground mb-1">
            {activeTab === 'posted'
              ? 'No posted tasks yet'
              : enrolledFilter === 'all'
              ? 'No enrolled tasks yet'
              : `No ${filterButtons.find((b) => b.key === enrolledFilter)?.label.toLowerCase()} tasks`}
          </p>
          <p className="text-sm text-muted mb-5">
            {activeTab === 'posted'
              ? 'Publish a task to start collecting submissions from the community.'
              : 'Browse open microtasks to start earning.'}
          </p>
          {activeTab === 'posted' ? (
            <Link to="/post-task" className="btn btn-primary btn-sm">
              Post Your First Task
            </Link>
          ) : enrolledFilter === 'all' ? (
            <Link to="/tasks" className="btn btn-primary btn-sm">
              Browse Open Tasks
            </Link>
          ) : (
            <button
              onClick={() => setEnrolledFilter('all')}
              className="btn btn-secondary btn-sm"
            >
              Show All Enrolled
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const subBadge = badgeConfig[getSubmissionCategory(task)];
            return (
              <Link
                key={task._id}
                to={`/tasks/${task._id}`}
                className="card card-hover p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition">
                      {task.title}
                    </h3>
                    <span className={`badge ${taskStatusBadge[task.status] || 'badge-neutral'} capitalize`}>
                      {task.status}
                    </span>
                    {activeTab === 'enrolled' && subBadge && (
                      <span className={`badge ${subBadge.cls}`}>{subBadge.label}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="font-mono font-semibold text-primary num">
                      {formatRs(task.reward)}
                    </span>
                    <span>{formatCategory(task.category)}</span>
                    <span className="num">
                      {task.enrolledUsers?.length || 0} / {task.maxWorkers} workers
                    </span>
                    <span>Due {formatDate(task.deadline)}</span>
                  </div>

                  {activeTab === 'enrolled' &&
                    task.submissionStatus?.status === 'rejected' &&
                    task.submissionStatus?.reviewNote && (
                      <p className="text-xs text-danger-foreground bg-danger-soft/60 border border-danger/20 rounded-lg px-3 py-2 mt-2.5">
                        <span className="font-semibold">Rejection reason:</span>{' '}
                        {task.submissionStatus.reviewNote}
                      </p>
                    )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground group-hover:text-primary shrink-0">
                  Open <FaArrowRight size={10} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyTasks;
