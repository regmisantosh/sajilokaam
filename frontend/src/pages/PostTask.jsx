import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

    const totalCost = Number(form.reward) * Number(form.maxWorkers);

    setLoading(true);
    try {
      await api.post('/tasks', {
        ...form,
        reward: Number(form.reward),
        maxWorkers: Number(form.maxWorkers),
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

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Post a New Task</h1>

      {!user?.isVerified && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-yellow-800">You must verify your account before posting tasks.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
            rows={4}
            required
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Deadline</label>
            <input
              type="date"
              name="deadline"
              value={form.deadline}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reward per Worker (Rs.)</label>
            <input
              type="number"
              name="reward"
              value={form.reward}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
              min="1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Workers</label>
            <input
              type="number"
              name="maxWorkers"
              value={form.maxWorkers}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
              min="1"
              required
            />
          </div>
        </div>

        {totalCost > 0 && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-sm">
            <p className="text-indigo-800">
              Total cost: <span className="font-bold">Rs. {totalCost}</span> ({form.reward} x {form.maxWorkers} workers)
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Instructions (optional)</label>
          <textarea
            name="instructions"
            value={form.instructions}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
            rows={3}
            placeholder="Detailed instructions for workers..."
          />
        </div>

        <button
          type="submit"
          disabled={loading || !user?.isVerified}
          className="w-full bg-indigo-600 text-white py-2 rounded-md hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {loading ? 'Posting...' : 'Post Task'}
        </button>
      </form>
    </div>
  );
};

export default PostTask;
