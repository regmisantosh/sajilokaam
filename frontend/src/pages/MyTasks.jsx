import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const badgeConfig = {
  not_submitted: { label: 'Not Submitted', cls: 'badge-neutral' },
  pending: { label: 'Pending Review', cls: 'badge-warning' },
  approved: { label: 'Approved', cls: 'badge-success' },
  rejected: { label: 'Rejected', cls: 'badge-danger' },
};

const MyTasks = () => {
  const [postedTasks, setPostedTasks] = useState([]);
  const [enrolledTasks, setEnrolledTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('posted');
  const [enrolledFilter, setEnrolledFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const [posted, enrolled] = await Promise.all([
          api.get('/tasks/my-posted'),
          api.get('/tasks/my-enrolled'),
        ]);
        setPostedTasks(posted.data);
        setEnrolledTasks(enrolled.data);
      } catch (error) {
        console.error('Failed to fetch tasks');
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  // Categorize enrolled tasks by submission status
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

  const statusBadge = (task) => {
    const c = badgeConfig[getSubmissionCategory(task)];
    return <span className={`badge ${c.cls}`}>{c.label}</span>;
  };

  const filterButtons = [
    { key: 'all', label: 'All' },
    { key: 'not_submitted', label: 'Not Submitted' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title mb-6">My Tasks</h1>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('posted')}
          className={`tab ${activeTab === 'posted' ? 'tab-active' : ''}`}
        >
          Posted ({postedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('enrolled')}
          className={`tab ${activeTab === 'enrolled' ? 'tab-active' : ''}`}
        >
          Enrolled ({enrolledTasks.length})
        </button>
      </div>

      {/* Status filter tabs for enrolled tasks */}
      {activeTab === 'enrolled' && enrolledTasks.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              onClick={() => setEnrolledFilter(btn.key)}
              className={`badge cursor-pointer transition ${
                enrolledFilter === btn.key ? 'badge-brand ring-1 ring-primary/40' : 'badge-neutral hover:text-foreground'
              }`}
            >
              {btn.label} ({enrolledCounts[btn.key]})
            </button>
          ))}
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="empty-state">
          <p className="text-lg font-medium text-foreground">
            {activeTab === 'posted'
              ? 'No posted tasks yet'
              : enrolledFilter === 'all'
              ? 'No enrolled tasks yet'
              : `No ${filterButtons.find((b) => b.key === enrolledFilter)?.label.toLowerCase()} tasks`}
          </p>
          {activeTab === 'posted' ? (
            <Link to="/post-task" className="text-primary hover:underline mt-2 inline-block">
              Post your first task
            </Link>
          ) : enrolledFilter === 'all' ? (
            <Link to="/tasks" className="text-primary hover:underline mt-2 inline-block">
              Browse available tasks
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task._id} className="card card-hover p-5 flex justify-between items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-foreground truncate">{task.title}</h3>
                  {activeTab === 'enrolled' && statusBadge(task)}
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-muted mt-1">
                  <span className="font-semibold text-primary">Rs. {task.reward}</span>
                  <span>{task.enrolledUsers?.length || 0} / {task.maxWorkers} workers</span>
                  <span className={`font-medium ${
                    task.status === 'open' ? 'text-success' :
                    task.status === 'closed' ? 'text-warning' : 'text-muted'
                  }`}>
                    {task.status}
                  </span>
                </div>
                {activeTab === 'enrolled' && task.submissionStatus?.status === 'rejected' && task.submissionStatus?.reviewNote && (
                  <p className="text-sm text-danger mt-1">
                    <span className="font-medium">Reason:</span> {task.submissionStatus.reviewNote}
                  </p>
                )}
              </div>
              <Link to={`/tasks/${task._id}`} className="btn btn-primary btn-sm">
                View
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTasks;
