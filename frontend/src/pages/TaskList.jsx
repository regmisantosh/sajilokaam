import { useState, useEffect, useCallback, useRef } from 'react';
import { FaSearch } from 'react-icons/fa';
import api from '../utils/api';
import TaskCard from '../components/TaskCard';

const categories = ['all', 'survey', 'data-entry', 'review', 'testing', 'social-media', 'writing', 'design', 'other'];

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const searchRef = useRef('');

  const fetchTasks = useCallback(async (searchQuery) => {
    setLoading(true);
    try {
      const params = {};
      if (category !== 'all') params.category = category;
      if (searchQuery) params.search = searchQuery;

      const { data } = await api.get('/tasks', { params });
      setTasks(data);
    } catch {
      console.error('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchTasks(searchRef.current);
  }, [fetchTasks]);

  const handleSearch = (e) => {
    e.preventDefault();
    searchRef.current = search;
    fetchTasks(search);
  };

  return (
    <div className="page">
      <h1 className="page-title mb-1">Browse Tasks</h1>
      <p className="text-muted mb-6">Find microtasks and start earning.</p>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3 mb-8">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        <select value={category} onChange={(e) => setCategory(e.target.value)} className="select md:w-56">
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1).replace('-', ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="spinner h-12 w-12" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p className="text-lg font-medium text-foreground">No tasks found</p>
          <p className="text-sm">Try a different search or category</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
};

export default TaskList;
