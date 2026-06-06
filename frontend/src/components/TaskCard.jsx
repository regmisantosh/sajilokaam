import { Link } from 'react-router-dom';

const categoryColors = {
  'survey': 'bg-blue-100 text-blue-800',
  'data-entry': 'bg-green-100 text-green-800',
  'review': 'bg-yellow-100 text-yellow-800',
  'testing': 'bg-purple-100 text-purple-800',
  'social-media': 'bg-pink-100 text-pink-800',
  'writing': 'bg-orange-100 text-orange-800',
  'design': 'bg-teal-100 text-teal-800',
  'other': 'bg-gray-100 text-gray-800',
};

const TaskCard = ({ task }) => {
  const spotsLeft = task.maxWorkers - task.enrolledUsers.length;
  const isExpired = new Date(task.deadline) < new Date();

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-5 hover:shadow-lg transition">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-lg font-semibold text-gray-800 line-clamp-1">{task.title}</h3>
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${categoryColors[task.category] || categoryColors.other}`}>
          {task.category}
        </span>
      </div>

      <p className="text-gray-600 text-sm mb-4 line-clamp-2">{task.description}</p>

      <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
        <span className="font-semibold text-green-600">Rs. {task.reward}</span>
        <span>{spotsLeft > 0 ? `${spotsLeft} spots left` : 'Full'}</span>
      </div>

      <div className="flex justify-between items-center">
        <span className={`text-xs ${isExpired ? 'text-red-500' : 'text-gray-400'}`}>
          {isExpired ? 'Expired' : `Deadline: ${new Date(task.deadline).toLocaleDateString()}`}
        </span>
        <Link
          to={`/tasks/${task._id}`}
          className="bg-indigo-600 text-white text-sm px-4 py-1.5 rounded-md hover:bg-indigo-700 transition"
        >
          View Details
        </Link>
      </div>
    </div>
  );
};

export default TaskCard;
