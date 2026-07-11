import { Link } from 'react-router-dom';
import { FaUsers, FaRegClock, FaUserCircle } from 'react-icons/fa';

const viewerStatus = {
  mine: { label: 'Your task', cls: 'badge-brand' },
  not_enrolled: { label: 'Not Enrolled', cls: 'badge-neutral' },
  enrolled: { label: 'Enrolled', cls: 'badge-warning' },
  submitted: { label: 'Submitted', cls: 'badge-warning' },
  rejected: { label: 'Rejected', cls: 'badge-danger' },
  completed: { label: 'Completed', cls: 'badge-success' },
};

const categoryColors = {
  'survey': 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  'data-entry': 'bg-green-500/10 text-green-600 dark:text-green-300',
  'review': 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-300',
  'testing': 'bg-purple-500/10 text-purple-600 dark:text-purple-300',
  'social-media': 'bg-pink-500/10 text-pink-600 dark:text-pink-300',
  'writing': 'bg-orange-500/10 text-orange-600 dark:text-orange-300',
  'design': 'bg-teal-500/10 text-teal-600 dark:text-teal-300',
  'other': 'bg-surface-2 text-muted',
};

const TaskCard = ({ task }) => {
  const spotsLeft = task.maxWorkers - task.enrolledUsers.length;
  const isExpired = new Date(task.deadline) < new Date();
  const status = viewerStatus[task.viewerStatus];

  return (
    <div className="card card-hover p-5 flex flex-col">
      <div className="flex justify-between items-start gap-3 mb-2">
        <h3 className="text-base font-semibold text-foreground line-clamp-1">{task.title}</h3>
        <span className={`badge shrink-0 ${categoryColors[task.category] || categoryColors.other}`}>
          {task.category}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="flex items-center gap-1.5 text-xs text-muted min-w-0">
          <FaUserCircle className="shrink-0" />
          <span className="truncate">{task.postedBy?.name || 'Unknown'}</span>
        </span>
        {status && <span className={`badge shrink-0 ${status.cls}`}>{status.label}</span>}
      </div>

      <p className="text-muted text-sm mb-4 line-clamp-2 flex-1">{task.description}</p>

      <div className="flex items-center justify-between mb-4">
        <span className="text-lg font-bold text-primary">Rs. {task.reward}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <FaUsers /> {spotsLeft > 0 ? `${spotsLeft} spots left` : 'Full'}
        </span>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className={`flex items-center gap-1.5 text-xs ${isExpired ? 'text-danger' : 'text-muted'}`}>
          <FaRegClock />
          {isExpired ? 'Expired' : new Date(task.deadline).toLocaleDateString()}
        </span>
        <Link to={`/tasks/${task._id}`} className="btn btn-primary btn-sm">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default TaskCard;
