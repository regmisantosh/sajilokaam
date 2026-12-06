import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';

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
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const TaskDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proofText, setProofText] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [rejectReasonMap, setRejectReasonMap] = useState({});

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

  const handleClose = async () => {
    if (!window.confirm('Close this task? Unused escrow is refunded to your wallet and no new workers can enroll.')) return;
    try {
      const { data } = await api.post(`/tasks/${id}/close`);
      toast.success(data.message || 'Task closed');
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to close task');
    }
  };

  const handleCancelEnrollment = async () => {
    if (!window.confirm('Cancel your enrollment in this task?')) return;
    try {
      await api.post(`/tasks/${id}/cancel-enrollment`);
      toast.success('Enrollment cancelled');
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel enrollment');
    }
  };

  const handleEnroll = async () => {
    if (!window.confirm('Enroll in this task? You commit to completing it before the deadline.')) return;
    try {
      await api.post(`/tasks/${id}/enroll`);
      toast.success('Enrolled successfully!');
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to enroll');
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
      toast.success('Submission sent!');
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
      fetchTask();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} submission`);
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  if (!task) {
    return <div className="empty-state">Task not found</div>;
  }

  const isEnrolled = user && task.enrolledUsers.some((u) => u._id === user._id);
  const isOwner = user && task.postedBy?._id === user._id;
  const hasSubmitted = submissions.some((s) => s.user?._id === user?._id);
  const spotsLeft = task.maxWorkers - task.enrolledUsers.length;
  const isExpired = task.status === 'expired' || new Date(task.deadline) < new Date();
  const isCancelled = task.status === 'cancelled';
  const isClosed = isExpired || isCancelled;
  const canClose = isOwner && (task.status === 'open' || task.status === 'closed');
  const canCancelEnrollment = isEnrolled && !isOwner && !isClosed && !hasSubmitted;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="card p-8">
        <div className="flex justify-between items-start gap-4 mb-5">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">{task.title}</h1>
          <span className={`badge shrink-0 ${badgeFor(task.status)}`}>{cap(task.status)}</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-6 text-sm text-muted">
          <p><span className="font-medium text-foreground">Category:</span> {task.category}</p>
          <p><span className="font-medium text-foreground">Reward:</span> <span className="text-primary font-bold">Rs. {task.reward}</span></p>
          <p><span className="font-medium text-foreground">Posted by:</span> {task.postedBy?.name || 'Unknown'}</p>
          <p><span className="font-medium text-foreground">Deadline:</span> {new Date(task.deadline).toLocaleDateString()}</p>
          <p><span className="font-medium text-foreground">Workers:</span> {task.enrolledUsers.length} / {task.maxWorkers} ({spotsLeft} spots left)</p>
        </div>

        <div className="mb-6">
          <h2 className="section-title mb-2">Description</h2>
          <p className="text-muted whitespace-pre-wrap">{task.description}</p>
        </div>

        {task.instructions && (
          <div className="mb-6">
            <h2 className="section-title mb-2">Instructions</h2>
            <p className="text-muted whitespace-pre-wrap">{task.instructions}</p>
          </div>
        )}

        {/* Action Buttons */}
        {user && !isOwner && !isEnrolled && task.status === 'open' && !isExpired && (
          <button onClick={handleEnroll} className="btn btn-primary">
            Enroll in Task
          </button>
        )}

        {canClose && (
          <button onClick={handleClose} className="btn btn-danger">
            Close Task
          </button>
        )}

        {canCancelEnrollment && (
          <button onClick={handleCancelEnrollment} className="btn btn-danger mt-3">
            Cancel Enrollment
          </button>
        )}

        {/* Closed / expired notice */}
        {isClosed && !isOwner && !hasSubmitted && (
          <div className="alert alert-danger">
            {isCancelled
              ? 'This task has been closed. Enrollment and submissions are no longer accepted.'
              : isEnrolled
              ? 'This task has expired. The submission window is closed.'
              : 'This task has expired. Enrollment is closed.'}
          </div>
        )}

        {/* Submission Form */}
        {isEnrolled && !hasSubmitted && !isClosed && (
          <div className="mt-8 bg-surface-2 rounded-[var(--radius)] p-6 border border-border">
            <h2 className="section-title mb-4">Submit Your Work</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Proof / Description</label>
                <textarea
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  className="textarea"
                  rows={4}
                  placeholder="Describe your completed work..."
                />
              </div>
              <div>
                <label className="label">Upload Proof (optional)</label>
                <input
                  type="file"
                  onChange={(e) => setProofFile(e.target.files[0])}
                  className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-soft file:text-primary-soft-foreground file:font-medium hover:file:opacity-80 file:cursor-pointer"
                  accept="image/*,.pdf"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Submitting...' : 'Submit Work'}
              </button>
            </form>
          </div>
        )}

        {hasSubmitted && !isOwner && (
          <div className="mt-6">
            {submissions
              .filter((s) => s.user?._id === user?._id)
              .map((sub) => (
                <div
                  key={sub._id}
                  className={`alert ${
                    sub.status === 'approved' ? 'alert-brand' : sub.status === 'rejected' ? 'alert-danger' : 'alert-warning'
                  }`}
                >
                  <div className="flex justify-between items-center gap-3 mb-2">
                    <p className="font-medium">
                      {sub.status === 'approved'
                        ? 'Your submission has been accepted!'
                        : sub.status === 'rejected'
                        ? 'Your submission has been rejected.'
                        : 'Your submission is pending review.'}
                    </p>
                    <span className={`badge shrink-0 ${badgeFor(sub.status)}`}>{cap(sub.status)}</span>
                  </div>
                  {sub.status === 'approved' && (
                    <p className="text-sm">Rs. {task.reward} has been credited to your wallet.</p>
                  )}
                  {sub.reviewNote && (
                    <div className="mt-2 text-sm">
                      <span className="font-medium">
                        {sub.status === 'rejected' ? 'Rejection Reason:' : 'Review Note:'}
                      </span>{' '}
                      {sub.reviewNote}
                    </div>
                  )}
                  <p className="text-xs text-muted mt-2">
                    Submitted on {new Date(sub.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
          </div>
        )}

        {/* Submissions list (visible to task owner) */}
        {isOwner && submissions.length > 0 && (
          <div className="mt-8">
            <h2 className="section-title mb-4">Submissions ({submissions.length})</h2>
            <div className="space-y-4">
              {submissions.map((sub) => (
                <div key={sub._id} className="bg-surface-2 rounded-[var(--radius)] p-4 border border-border">
                  <div className="flex justify-between items-center gap-3 mb-2">
                    <span className="font-medium text-foreground">{sub.user?.name}</span>
                    <span className={`badge ${badgeFor(sub.status)}`}>{sub.status}</span>
                  </div>
                  {sub.proofText && <p className="text-sm text-muted">{sub.proofText}</p>}
                  {sub.proofImage && (
                    <div className="mt-2">
                      <a
                        href={
                          /^https?:\/\//.test(sub.proofImage)
                            ? sub.proofImage
                            : `${api.defaults.baseURL?.replace('/api', '')}/uploads/${sub.proofImage}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        View Proof File
                      </a>
                    </div>
                  )}
                  <p className="text-xs text-muted mt-2">{new Date(sub.createdAt).toLocaleString()}</p>

                  {sub.status === 'pending' && (
                    <div className="mt-3 space-y-3 border-t border-border pt-3">
                      <div>
                        <label className="label">
                          Review Note{' '}
                          <span className="text-muted text-xs font-normal">(required for rejection)</span>
                        </label>
                        <textarea
                          value={rejectReasonMap[sub._id] || ''}
                          onChange={(e) =>
                            setRejectReasonMap((prev) => ({ ...prev, [sub._id]: e.target.value }))
                          }
                          className="textarea text-sm"
                          rows={2}
                          placeholder="Provide a reason (compulsory for rejection)..."
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReview(sub._id, 'approve')}
                          disabled={reviewingId === sub._id}
                          className="btn btn-primary btn-sm"
                        >
                          {reviewingId === sub._id ? 'Processing...' : 'Accept'}
                        </button>
                        <button
                          onClick={() => handleReview(sub._id, 'reject')}
                          disabled={reviewingId === sub._id}
                          className="btn btn-danger btn-sm"
                        >
                          {reviewingId === sub._id ? 'Processing...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  )}

                  {sub.status !== 'pending' && sub.reviewNote && (
                    <div className="mt-2 text-sm text-muted">
                      <span className="font-medium text-foreground">Review Note:</span> {sub.reviewNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskDetail;
