import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';
import ConfirmDialog from '../components/ConfirmDialog';
import FileDropzone from '../components/FileDropzone';
import { formatRs, formatDate, formatDeadline, formatCategory } from '../utils/format';
import {
  FaArrowLeft,
  FaRegClock,
  FaUsers,
  FaExternalLinkAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaHourglassHalf,
} from 'react-icons/fa';

const statusBadge = {
  open: 'badge-success',
  approved: 'badge-success',
  completed: 'badge-brand',
  closed: 'badge-warning',
  cancelled: 'badge-danger',
  pending: 'badge-warning',
  expired: 'badge-danger',
  rejected: 'badge-danger',
};
const badgeFor = (s) => statusBadge[s] || 'badge-neutral';
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

const TaskDetail = () => {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const [task, setTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proofText, setProofText] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [rejectReasonMap, setRejectReasonMap] = useState({});
  const [confirmAction, setConfirmAction] = useState(null); // 'enroll' | 'close' | 'cancel'
  const [actionBusy, setActionBusy] = useState(false);

  const fetchTask = useCallback(async () => {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data.task);
      setSubmissions(data.submissions);
    } catch {
      toast.error('Failed to load task');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data } = await api.get(`/tasks/${id}`);
        if (!cancelled) {
          setTask(data.task);
          setSubmissions(data.submissions);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load task');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction === 'enroll') {
        await api.post(`/tasks/${id}/enroll`);
        toast.success('Enrolled successfully!');
      } else if (confirmAction === 'close') {
        const { data } = await api.post(`/tasks/${id}/close`);
        toast.success(data.message || 'Task closed');
        refreshUser().catch(() => {});
      } else if (confirmAction === 'cancel') {
        await api.post(`/tasks/${id}/cancel-enrollment`);
        toast.success('Enrollment cancelled');
      }
      setConfirmAction(null);
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!proofText.trim()) {
      toast.error('Please describe your work before submitting');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('proofText', proofText);
      if (proofFile) formData.append('proof', proofFile);

      await api.post(`/tasks/${id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Work submitted for review!');
      setProofText('');
      setProofFile(null);
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (submissionId, action) => {
    if (action === 'reject' && (!rejectReasonMap[submissionId] || !rejectReasonMap[submissionId].trim())) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setReviewingId(submissionId);
    try {
      await api.put(`/tasks/${id}/submissions/${submissionId}/review`, {
        action,
        reviewNote: rejectReasonMap[submissionId] || '',
      });
      toast.success(`Submission ${action}d successfully!`);
      setRejectReasonMap((prev) => {
        const updated = { ...prev };
        delete updated[submissionId];
        return updated;
      });
      refreshUser().catch(() => {});
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} submission`);
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="skeleton h-4 w-28 mb-6" />
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 card p-7 space-y-4">
            <div className="skeleton h-8 w-2/3" />
            <div className="skeleton h-24 w-full" />
            <div className="skeleton h-24 w-full" />
          </div>
          <div className="lg:col-span-4 card p-6 space-y-4">
            <div className="skeleton h-8 w-1/2" />
            <div className="skeleton h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="page">
        <div className="empty-state">
          <p className="text-base font-semibold text-foreground mb-1">Task not found</p>
          <p className="text-sm text-muted mb-4">It may have been removed or the link is invalid.</p>
          <Link to="/tasks" className="btn btn-primary btn-sm">Back to Tasks</Link>
        </div>
      </div>
    );
  }

  const isEnrolled = user && task.enrolledUsers.some((u) => u._id === user._id);
  const isOwner = user && task.postedBy?._id === user._id;
  const hasSubmitted = submissions.some((s) => s.user?._id === user?._id);
  const spotsLeft = Math.max(0, task.maxWorkers - task.enrolledUsers.length);
  const fillPct = Math.min(100, Math.round((task.enrolledUsers.length / Math.max(1, task.maxWorkers)) * 100));
  const deadlineInfo = formatDeadline(task.deadline);
  const isExpired = task.status === 'expired' || deadlineInfo.expired;
  const isCancelled = task.status === 'cancelled';
  const isClosed = isExpired || isCancelled;
  const canClose = isOwner && (task.status === 'open' || task.status === 'closed');
  const canCancelEnrollment = isEnrolled && !isOwner && !isClosed && !hasSubmitted;

  const dialogConfig = {
    enroll: {
      title: 'Enroll in this task?',
      description: `You are committing to complete "${task.title}" before ${formatDate(task.deadline)}. You can submit your work once enrolled.`,
      confirmLabel: 'Confirm Enrollment',
      variant: 'primary',
    },
    close: {
      title: 'Close this task early?',
      description:
        'No new workers will be able to enroll or submit. Escrow for unsubmitted slots will be refunded to your wallet immediately; pending submissions stay open for your review.',
      confirmLabel: 'Close Task',
      variant: 'danger',
    },
    cancel: {
      title: 'Cancel your enrollment?',
      description:
        'Your reserved spot will be released back to other workers. You can re-enroll later only if slots remain open.',
      confirmLabel: 'Cancel Enrollment',
      variant: 'danger',
    },
  };

  return (
    <div className="page">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-foreground transition mb-6"
      >
        <FaArrowLeft size={11} /> Back to Open Tasks
      </Link>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Task Brief Card */}
          <div className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="badge badge-neutral">{formatCategory(task.category)}</span>
              <span className={`badge ${badgeFor(task.status)}`}>{cap(task.status)}</span>
              {isOwner && <span className="badge badge-brand">Your Task</span>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight mb-2">
              {task.title}
            </h1>
            <p className="text-xs text-muted pb-5 border-b border-border">
              Posted by <span className="font-medium text-foreground">{task.postedBy?.name || 'Unknown'}</span>
              {' · '}Created {formatDate(task.createdAt)}
            </p>

            <div className="pt-5 space-y-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Description
                </h2>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </p>
              </div>

              {task.instructions && (
                <div className="p-4 rounded-xl bg-surface-2/70 border border-border">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                    Instructions &amp; Proof Requirements
                  </h2>
                  <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {task.instructions}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Closed / Expired notice for non-owners */}
          {isClosed && !isOwner && !hasSubmitted && (
            <div className="alert alert-danger">
              {isCancelled
                ? 'This task has been closed by the poster. Enrollment and submissions are no longer accepted.'
                : isEnrolled
                ? 'This task has expired. The submission window is closed.'
                : 'This task has expired. Enrollment is closed.'}
            </div>
          )}

          {/* Worker Submission Form */}
          {isEnrolled && !hasSubmitted && !isClosed && (
            <div className="card p-6 sm:p-8">
              <h2 className="section-title mb-1">Submit Your Work</h2>
              <p className="text-xs text-muted mb-5">
                Provide clear details and attach proof if requested by the poster.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="proof-text" className="label">Proof / Work Summary</label>
                  <textarea
                    id="proof-text"
                    value={proofText}
                    onChange={(e) => setProofText(e.target.value)}
                    className="textarea"
                    rows={4}
                    placeholder="Describe what you completed, links, reference IDs, etc..."
                    required
                  />
                </div>
                <div>
                  <label className="label">Attachment (Optional)</label>
                  <FileDropzone file={proofFile} onChange={setProofFile} />
                </div>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Submitting...' : 'Submit for Review'}
                </button>
              </form>
            </div>
          )}

          {/* Worker's Own Submission Status */}
          {hasSubmitted && !isOwner && (
            <div className="space-y-4">
              {submissions
                .filter((s) => s.user?._id === user?._id)
                .map((sub) => (
                  <div
                    key={sub._id}
                    className={`alert ${
                      sub.status === 'approved'
                        ? 'alert-brand'
                        : sub.status === 'rejected'
                        ? 'alert-danger'
                        : 'alert-warning'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2 font-semibold">
                        {sub.status === 'approved' ? (
                          <FaCheckCircle />
                        ) : sub.status === 'rejected' ? (
                          <FaTimesCircle />
                        ) : (
                          <FaHourglassHalf />
                        )}
                        <span>
                          {sub.status === 'approved'
                            ? 'Submission accepted!'
                            : sub.status === 'rejected'
                            ? 'Submission rejected'
                            : 'Submission pending review'}
                        </span>
                      </div>
                      <span className={`badge ${badgeFor(sub.status)}`}>{cap(sub.status)}</span>
                    </div>

                    {sub.status === 'approved' && (
                      <p className="text-sm font-medium num">
                        {formatRs(task.reward)} has been credited to your wallet.
                      </p>
                    )}

                    {sub.reviewNote && (
                      <div className="mt-2.5 p-3 rounded-lg bg-surface/60 text-sm">
                        <span className="font-semibold">
                          {sub.status === 'rejected' ? 'Rejection Reason: ' : 'Review Note: '}
                        </span>
                        {sub.reviewNote}
                      </div>
                    )}

                    <p className="text-xs opacity-75 mt-2.5">
                      Submitted on {new Date(sub.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {/* Poster Submissions Review List */}
          {isOwner && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="section-title text-base">
                  Submissions <span className="text-muted font-mono text-sm ml-1">({submissions.length})</span>
                </h2>
              </div>

              {submissions.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted">
                  No submissions received yet. Enrolled workers will appear here once they submit proof.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {submissions.map((sub) => (
                    <div key={sub._id} className="p-6">
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <div>
                          <span className="font-semibold text-sm text-foreground">
                            {sub.user?.name || 'Worker'}
                          </span>
                          <span className="text-xs text-muted ml-2">
                            {new Date(sub.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <span className={`badge ${badgeFor(sub.status)}`}>{cap(sub.status)}</span>
                      </div>

                      {sub.proofText && (
                        <p className="text-sm text-foreground/90 whitespace-pre-wrap bg-surface-2/70 rounded-lg p-3.5 border border-border">
                          {sub.proofText}
                        </p>
                      )}

                      {sub.proofImage && (
                        <div className="mt-3">
                          <a
                            href={
                              /^https?:\/\//.test(sub.proofImage)
                                ? sub.proofImage
                                : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${sub.proofImage}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                          >
                            View attached proof <FaExternalLinkAlt size={10} />
                          </a>
                        </div>
                      )}

                      {sub.status === 'pending' && (
                        <div className="mt-4 pt-4 border-t border-border space-y-3">
                          <div>
                            <label className="label">
                              Review Note{' '}
                              <span className="normal-case font-normal text-muted">(required if rejecting)</span>
                            </label>
                            <textarea
                              value={rejectReasonMap[sub._id] || ''}
                              onChange={(e) =>
                                setRejectReasonMap((prev) => ({ ...prev, [sub._id]: e.target.value }))
                              }
                              className="textarea text-sm"
                              rows={2}
                              placeholder="Optional feedback or mandatory reason for rejection..."
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleReview(sub._id, 'approve')}
                              disabled={reviewingId === sub._id}
                              className="btn btn-primary btn-sm"
                            >
                              {reviewingId === sub._id ? 'Processing...' : `Approve & Pay ${formatRs(task.reward)}`}
                            </button>
                            <button
                              onClick={() => handleReview(sub._id, 'reject')}
                              disabled={reviewingId === sub._id}
                              className="btn btn-danger-soft btn-sm"
                            >
                              {reviewingId === sub._id ? 'Processing...' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      )}

                      {sub.status !== 'pending' && sub.reviewNote && (
                        <p className="mt-3 text-xs text-muted">
                          <span className="font-semibold text-foreground">Review note:</span> {sub.reviewNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="card p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Reward per Worker
            </p>
            <p className="text-3xl font-bold text-primary num font-mono mt-1">
              {formatRs(task.reward)}
            </p>

            <div className="my-5 pt-5 border-t border-border space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-muted flex items-center gap-1.5">
                    <FaUsers size={11} /> Worker Slots
                  </span>
                  <span className="font-semibold text-foreground num font-mono">
                    {task.enrolledUsers.length} / {task.maxWorkers}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
                <p className="text-xs text-muted mt-1">
                  {spotsLeft > 0 ? `${spotsLeft} spots available` : 'All spots filled'}
                </p>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted flex items-center gap-1.5 text-xs">
                  <FaRegClock size={11} /> Deadline
                </span>
                <span
                  className={`text-xs font-semibold ${
                    deadlineInfo.expired ? 'text-danger' : 'text-foreground'
                  }`}
                >
                  {formatDate(task.deadline)} ({deadlineInfo.label})
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted text-xs">Total Escrow</span>
                <span className="text-xs font-semibold text-foreground num font-mono">
                  {formatRs(task.reward * task.maxWorkers)}
                </span>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="space-y-2.5">
              {user && !isOwner && !isEnrolled && task.status === 'open' && !isExpired && (
                <button
                  onClick={() => setConfirmAction('enroll')}
                  className="btn btn-primary w-full"
                >
                  Enroll in Task
                </button>
              )}

              {canClose && (
                <button
                  onClick={() => setConfirmAction('close')}
                  className="btn btn-danger-soft w-full"
                >
                  Close Task &amp; Refund Unused Escrow
                </button>
              )}

              {canCancelEnrollment && (
                <button
                  onClick={() => setConfirmAction('cancel')}
                  className="btn btn-danger-soft w-full"
                >
                  Cancel Enrollment
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <ConfirmDialog
          open={Boolean(confirmAction)}
          title={dialogConfig[confirmAction].title}
          description={dialogConfig[confirmAction].description}
          confirmLabel={dialogConfig[confirmAction].confirmLabel}
          variant={dialogConfig[confirmAction].variant}
          loading={actionBusy}
          onConfirm={executeConfirmAction}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
};

export default TaskDetail;
