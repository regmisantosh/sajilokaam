import { Link } from 'react-router-dom';
import { FaRegClock, FaArrowRight } from 'react-icons/fa';
import { formatRs, formatDeadline, formatCategory } from '../utils/format';

const viewerStatus = {
  mine: { label: 'Your Task', cls: 'badge-brand' },
  enrolled: { label: 'Enrolled', cls: 'badge-warning' },
  submitted: { label: 'Submitted', cls: 'badge-warning' },
  rejected: { label: 'Rejected', cls: 'badge-danger' },
  completed: { label: 'Completed', cls: 'badge-success' },
};

const TaskCard = ({ task }) => {
  const enrolledCount = task.enrolledUsers?.length || 0;
  const spotsLeft = Math.max(0, task.maxWorkers - enrolledCount);
  const fillPct = Math.min(100, Math.round((enrolledCount / Math.max(1, task.maxWorkers)) * 100));
  const deadline = formatDeadline(task.deadline);
  const status = viewerStatus[task.viewerStatus];

  return (
    <Link
      to={`/tasks/${task._id}`}
      className="card card-hover p-5 flex flex-col group"
    >
      {/* Top metadata */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="badge badge-neutral">{formatCategory(task.category)}</span>
        {status && <span className={`badge ${status.cls}`}>{status.label}</span>}
      </div>

      {/* Title & poster */}
      <h3 className="text-base font-semibold text-foreground line-clamp-1 group-hover:text-primary transition">
        {task.title}
      </h3>
      <p className="text-xs text-muted mt-0.5 mb-3">
        by <span className="text-foreground/80 font-medium">{task.postedBy?.name || 'Unknown'}</span>
      </p>

      {/* Description */}
      <p className="text-sm text-muted line-clamp-2 leading-relaxed mb-5 flex-1">
        {task.description}
      </p>

      {/* Reward & Capacity bar */}
      <div className="space-y-2.5 mb-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-lg font-bold text-primary num font-mono">
              {formatRs(task.reward)}
            </span>
            <span className="text-xs text-muted ml-1">/ worker</span>
          </div>
          <span className="text-xs text-muted num">
            {spotsLeft > 0 ? `${spotsLeft} of ${task.maxWorkers} left` : 'Full'}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary/80 transition-all"
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
        <span
          className={`flex items-center gap-1.5 ${
            deadline.expired
              ? 'text-danger font-medium'
              : deadline.urgent
              ? 'text-warning-foreground font-medium'
              : 'text-muted'
          }`}
        >
          <FaRegClock size={11} />
          {deadline.label}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-foreground group-hover:text-primary transition">
          Open <FaArrowRight size={10} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
};

export default TaskCard;
