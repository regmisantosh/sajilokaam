import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

const TaskDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proofText, setProofText] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchTask();
  }, [id]);

  const fetchTask = async () => {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data.task);
      setSubmissions(data.submissions);
    } catch (error) {
      toast.error('Failed to load task');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!task) {
    return <div className="text-center py-12 text-gray-500">Task not found</div>;
  }

  const isEnrolled = user && task.enrolledUsers.some((u) => u._id === user._id);
  const isOwner = user && task.postedBy._id === user._id;
  const hasSubmitted = submissions.some((s) => s.user?._id === user?._id);
  const spotsLeft = task.maxWorkers - task.enrolledUsers.length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex justify-between items-start mb-4">
          <h1 className="text-3xl font-bold text-gray-800">{task.title}</h1>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            task.status === 'open' ? 'bg-green-100 text-green-800' :
            task.status === 'closed' ? 'bg-yellow-100 text-yellow-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-6 text-sm text-gray-600">
          <p><span className="font-medium">Category:</span> {task.category}</p>
          <p><span className="font-medium">Reward:</span> <span className="text-green-600 font-bold">Rs. {task.reward}</span></p>
          <p><span className="font-medium">Posted by:</span> {task.postedBy.name}</p>
          <p><span className="font-medium">Deadline:</span> {new Date(task.deadline).toLocaleDateString()}</p>
          <p><span className="font-medium">Workers:</span> {task.enrolledUsers.length} / {task.maxWorkers} ({spotsLeft} spots left)</p>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Description</h2>
          <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
        </div>

        {task.instructions && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Instructions</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{task.instructions}</p>
          </div>
        )}

        {/* Action Buttons */}
        {user && !isOwner && !isEnrolled && task.status === 'open' && (
          <button
            onClick={handleEnroll}
            className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 transition"
          >
            Enroll in Task
          </button>
        )}

        {/* Submission Form */}
        {isEnrolled && !hasSubmitted && (
          <div className="mt-8 bg-gray-50 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Submit Your Work</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Proof / Description</label>
                <textarea
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  rows={4}
                  placeholder="Describe your completed work..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Upload Proof (optional)</label>
                <input
                  type="file"
                  onChange={(e) => setProofFile(e.target.files[0])}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  accept="image/*,.pdf"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Work'}
              </button>
            </form>
          </div>
        )}

        {hasSubmitted && (
          <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-700 font-medium">You have submitted your work for this task.</p>
          </div>
        )}

        {/* Submissions list (visible to task owner) */}
        {isOwner && submissions.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Submissions ({submissions.length})</h2>
            <div className="space-y-4">
              {submissions.map((sub) => (
                <div key={sub._id} className="bg-gray-50 rounded-lg p-4 border">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">{sub.user?.name}</span>
                    <span className={`text-sm px-2 py-1 rounded-full ${
                      sub.status === 'approved' ? 'bg-green-100 text-green-800' :
                      sub.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {sub.status}
                    </span>
                  </div>
                  {sub.proofText && <p className="text-sm text-gray-600">{sub.proofText}</p>}
                  <p className="text-xs text-gray-400 mt-2">{new Date(sub.createdAt).toLocaleString()}</p>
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
