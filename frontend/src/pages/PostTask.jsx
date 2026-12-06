import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';
import toast from 'react-hot-toast';

const PostTask = () => {
  const { user } = useAuth();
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
      toast.success('Task posted successfully!');
      navigate('/my-tasks');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to post task');
    } finally {
      setLoading(false);
    }
  };

  const totalCost = (Number(form.reward) || 0) * (Number(form.maxWorkers) || 0);
  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="page-title mb-1">Post a New Task</h1>
      <p className="text-muted mb-6">Fund it from your wallet — escrow releases as work is approved.</p>

      {!user?.isVerified ? (
        <div className="alert alert-warning mb-6">
          You must{' '}
          <Link to="/verify" className="underline font-medium">verify your account</Link>{' '}
          before posting tasks.
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="card p-8 space-y-5">
        <div>
          <label className="label">Task Title</label>
          <input type="text" name="title" value={form.title} onChange={handleChange} className="input" required />
        </div>

        <div>
          <label className="label">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} className="textarea" rows={4} required />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Category</label>
            <select name="category" value={form.category} onChange={handleChange} className="select">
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
            <label className="label">Deadline</label>
            <input type="date" name="deadline" value={form.deadline} onChange={handleChange} min={minDate} className="input" required />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Reward per Worker (Rs.)</label>
            <input type="number" name="reward" value={form.reward} onChange={handleChange} className="input" min="1" required />
          </div>

          <div>
            <label className="label">Max Workers</label>
            <input type="number" name="maxWorkers" value={form.maxWorkers} onChange={handleChange} className="input" min="1" required />
          </div>
        </div>

        {totalCost > 0 && (
          <div className="alert alert-brand">
            Total cost: <span className="font-bold">Rs. {totalCost}</span> ({form.reward} × {form.maxWorkers} workers)
          </div>
        )}

        <div>
          <label className="label">Instructions (optional)</label>
          <textarea
            name="instructions"
            value={form.instructions}
            onChange={handleChange}
            className="textarea"
            rows={3}
            placeholder="Detailed instructions for workers..."
          />
        </div>

        <button type="submit" disabled={loading || !user?.isVerified} className="btn btn-primary w-full">
          {loading ? 'Posting...' : 'Post Task'}
        </button>
      </form>
      )}
    </div>
  );
};

export default PostTask;
