import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { formatRs, formatDate } from '../utils/format';
import { FaShieldAlt, FaExclamationTriangle, FaLock } from 'react-icons/fa';

const PostTask = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'survey',
    reward: '',
    maxWorkers: '',
    deadline: '',
    instructions: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user?.isVerified) {
      return toast.error('You must verify your account before posting tasks');
    }

    const rewardNum = Number(form.reward);
    const maxWorkersNum = Number(form.maxWorkers);

    if (!Number.isFinite(rewardNum) || rewardNum < 1) {
      return toast.error('Reward must be at least Rs. 1');
    }
    if (!Number.isInteger(maxWorkersNum) || maxWorkersNum < 1) {
      return toast.error('Max workers must be a whole number of at least 1');
    }

    setLoading(true);
    try {
      await api.post('/tasks', {
        ...form,
        reward: rewardNum,
        maxWorkers: maxWorkersNum,
      });
      toast.success('Task posted and escrow funded!');
      refreshUser().catch(() => {});
      navigate('/my-tasks');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to post task');
    } finally {
      setLoading(false);
    }
  };

  const rewardNum = Number(form.reward) || 0;
  const workersNum = Number(form.maxWorkers) || 0;
  const totalCost = rewardNum * workersNum;
  const walletBalance = user?.walletBalance ?? 0;
  const insufficientBalance = totalCost > 0 && totalCost > walletBalance;

  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <div className="page">
      <div className="mb-8">
        <p className="eyebrow mb-1">Create Microtask</p>
        <h1 className="page-title">Post a New Task</h1>
        <p className="text-sm text-muted mt-1">
          Set clear proof requirements and lock rewards in escrow. Unused slots refund automatically.
        </p>
      </div>

      {!user?.isVerified ? (
        <div className="card p-8 max-w-xl">
          <div className="flex items-start gap-3.5">
            <div className="grid place-items-center w-10 h-10 rounded-xl bg-warning-soft text-warning-foreground shrink-0">
              <FaShieldAlt size={16} />
            </div>
            <div>
              <h2 className="section-title mb-1">Identity verification required</h2>
              <p className="text-sm text-muted leading-relaxed mb-5">
                {user?.verificationStatus === 'pending'
                  ? 'Your verification document is currently under review. Once approved by an admin, you can fund and publish tasks.'
                  : 'To keep the marketplace safe for workers, only verified accounts can post tasks.'}
              </p>
              {user?.verificationStatus !== 'pending' && (
                <Link to="/verify" className="btn btn-primary btn-sm">
                  Verify Your Account
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Form Column */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 card p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <h2 className="section-title text-base pb-2 border-b border-border">Task Details</h2>

              <div>
                <label htmlFor="task-title" className="label">Task Title</label>
                <input
                  id="task-title"
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g., Complete a 5-minute product feedback survey"
                  required
                />
              </div>

              <div>
                <label htmlFor="task-desc" className="label">Description</label>
                <textarea
                  id="task-desc"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className="textarea"
                  rows={4}
                  placeholder="Explain the goal of the task and what workers need to do..."
                  required
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="task-category" className="label">Category</label>
                  <select
                    id="task-category"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="select"
                  >
                    <option value="survey">Survey</option>
                    <option value="data-entry">Data Entry</option>
                    <option value="review">Review</option>
                    <option value="testing">Testing</option>
                    <option value="social-media">Social Media</option>
                    <option value="writing">Writing</option>
                    <option value="design">Design</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="task-deadline" className="label">Deadline</label>
                  <input
                    id="task-deadline"
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                    min={minDate}
                    className="input"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="section-title text-base pb-2 border-b border-border">
                Budget &amp; Capacity
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="task-reward" className="label">Reward per Worker (Rs.)</label>
                  <input
                    id="task-reward"
                    type="number"
                    name="reward"
                    value={form.reward}
                    onChange={handleChange}
                    onWheel={(e) => e.target.blur()}
                    className="input font-mono num"
                    placeholder="100"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="task-workers" className="label">Max Workers</label>
                  <input
                    id="task-workers"
                    type="number"
                    name="maxWorkers"
                    value={form.maxWorkers}
                    onChange={handleChange}
                    onWheel={(e) => e.target.blur()}
                    className="input font-mono num"
                    placeholder="10"
                    min="1"
                    step="1"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="section-title text-base pb-2 border-b border-border">
                Proof Instructions
              </h2>

              <div>
                <label htmlFor="task-instructions" className="label">
                  Instructions for Workers <span className="normal-case font-normal text-muted">(optional)</span>
                </label>
                <textarea
                  id="task-instructions"
                  name="instructions"
                  value={form.instructions}
                  onChange={handleChange}
                  className="textarea"
                  rows={3}
                  placeholder="Specify step-by-step instructions and what screenshot or text proof is needed..."
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !user?.isVerified || insufficientBalance}
                className="btn btn-primary w-full sm:w-auto btn-lg"
              >
                {loading
                  ? 'Publishing...'
                  : totalCost > 0
                  ? `Publish & Lock ${formatRs(totalCost)}`
                  : 'Publish Task'}
              </button>
            </div>
          </form>

          {/* Sticky Escrow Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="card p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-4">
                <FaLock size={11} className="text-primary" /> Escrow Summary
              </div>

              <dl className="space-y-3 text-sm pb-4 border-b border-border">
                <div className="flex justify-between">
                  <dt className="text-muted">Reward / worker</dt>
                  <dd className="font-mono font-medium text-foreground num">
                    {rewardNum > 0 ? formatRs(rewardNum) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Worker slots</dt>
                  <dd className="font-mono font-medium text-foreground num">
                    {workersNum > 0 ? workersNum : '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Deadline</dt>
                  <dd className="font-medium text-foreground">
                    {form.deadline ? formatDate(form.deadline) : '—'}
                  </dd>
                </div>
              </dl>

              <div className="flex items-baseline justify-between py-4 border-b border-border">
                <span className="text-sm font-semibold text-foreground">Total Escrow</span>
                <span className="text-xl font-bold text-primary font-mono num">
                  {formatRs(totalCost)}
                </span>
              </div>

              <div className="pt-4 flex items-center justify-between text-xs">
                <span className="text-muted">Your Wallet Balance</span>
                <span
                  className={`font-mono font-semibold num ${
                    insufficientBalance ? 'text-danger' : 'text-foreground'
                  }`}
                >
                  {formatRs(walletBalance)}
                </span>
              </div>

              {insufficientBalance && (
                <div className="alert alert-danger mt-4 text-xs">
                  <div className="flex items-start gap-2">
                    <FaExclamationTriangle className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Insufficient wallet balance</p>
                      <p className="mt-0.5">
                        You need {formatRs(totalCost - walletBalance)} more.{' '}
                        <Link to="/wallet" className="underline font-semibold">
                          Deposit funds
                        </Link>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-xs text-muted leading-relaxed mt-4">
                Funds are held safely in escrow and released only when you approve submissions.
                Any unfilled slots are refunded automatically when the task closes or expires.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default PostTask;
