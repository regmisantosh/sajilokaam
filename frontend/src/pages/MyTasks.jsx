import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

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
    const category = getSubmissionCategory(task);
    const config = {
      not_submitted: { label: 'Not Submitted', bg: 'bg-gray-100', text: 'text-gray-700' },
      pending: { label: 'Pending Review', bg: 'bg-yellow-100', text: 'text-yellow-700' },
      approved: { label: 'Approved', bg: 'bg-green-100', text: 'text-green-700' },
      rejected: { label: 'Rejected', bg: 'bg-red-100', text: 'text-red-700' },
    };
    const c = config[category];
    return (
      <span className={`text-xs px-2 py-1 rounded-full font-medium ${c.bg} ${c.text}`}>
        {c.label}
      </span>
    );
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
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">My Tasks</h1>

      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveTab('posted')}
          className={`px-4 py-2 rounded-md font-medium transition ${
            activeTab === 'posted'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Posted ({postedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('enrolled')}
          className={`px-4 py-2 rounded-md font-medium transition ${
            activeTab === 'enrolled'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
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
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                enrolledFilter === btn.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {btn.label} ({enrolledCounts[btn.key]})
            </button>
          ))}
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">
            {activeTab === 'posted'
              ? 'No posted tasks yet'
              : enrolledFilter === 'all'
              ? 'No enrolled tasks yet'
              : `No ${filterButtons.find((b) => b.key === enrolledFilter)?.label.toLowerCase()} tasks`}
          </p>
          {activeTab === 'posted' ? (
            <Link to="/post-task" className="text-indigo-600 hover:underline mt-2 inline-block">
              Post your first task
            </Link>
          ) : enrolledFilter === 'all' ? (
            <Link to="/tasks" className="text-indigo-600 hover:underline mt-2 inline-block">
              Browse available tasks
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div key={task._id} className="bg-white rounded-lg shadow p-5 border flex justify-between items-center">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-gray-800">{task.title}</h3>
                  {activeTab === 'enrolled' && statusBadge(task)}
                </div>
                <div className="flex gap-4 text-sm text-gray-500 mt-1">
                  <span>Rs. {task.reward}</span>
                  <span>{task.enrolledUsers?.length || 0} / {task.maxWorkers} workers</span>
                  <span className={`font-medium ${
                    task.status === 'open' ? 'text-green-600' :
                    task.status === 'closed' ? 'text-yellow-600' : 'text-gray-600'
                  }`}>
                    {task.status}
                  </span>
                </div>
                {activeTab === 'enrolled' && task.submissionStatus?.status === 'rejected' && task.submissionStatus?.reviewNote && (
                  <p className="text-sm text-red-500 mt-1">
                    <span className="font-medium">Reason:</span> {task.submissionStatus.reviewNote}
                  </p>
                )}
              </div>
              <Link
                to={`/tasks/${task._id}`}
                className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-md hover:bg-indigo-700 transition ml-4"
              >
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
