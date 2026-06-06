import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const MyTasks = () => {
  const [postedTasks, setPostedTasks] = useState([]);
  const [enrolledTasks, setEnrolledTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('posted');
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

  const tasks = activeTab === 'posted' ? postedTasks : enrolledTasks;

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

      {tasks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">No {activeTab} tasks yet</p>
          {activeTab === 'posted' ? (
            <Link to="/post-task" className="text-indigo-600 hover:underline mt-2 inline-block">
              Post your first task
            </Link>
          ) : (
            <Link to="/tasks" className="text-indigo-600 hover:underline mt-2 inline-block">
              Browse available tasks
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div key={task._id} className="bg-white rounded-lg shadow p-5 border flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-gray-800">{task.title}</h3>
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
              </div>
              <Link
                to={`/tasks/${task._id}`}
                className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-md hover:bg-indigo-700 transition"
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
