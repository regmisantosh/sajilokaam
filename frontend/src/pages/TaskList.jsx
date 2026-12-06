import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FaSearch, FaPlus, FaTimes } from 'react-icons/fa';
import api from '../utils/api';
import TaskCard from '../components/TaskCard';
import { formatCategory } from '../utils/format';

const categories = [
  'all',
  'survey',
  'data-entry',
  'review',
  'testing',
  'social-media',
  'writing',
  'design',
  'other',
];

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const searchRef = useRef('');

  const fetchTasks = useCallback(
    async (searchQuery) => {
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
    },
    [category]
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const params = {};
        if (category !== 'all') params.category = category;
        if (searchRef.current) params.search = searchRef.current;

        const { data } = await api.get('/tasks', { params });
        if (!cancelled) setTasks(data);
      } catch {
        console.error('Failed to fetch tasks');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    searchRef.current = search;
    fetchTasks(search);
  };

  const handleClear = () => {
    setSearch('');
    searchRef.current = '';
    setCategory('all');
    if (category === 'all') {
      fetchTasks('');
    } else {
      setLoading(true);
    }
  };

  return (
    <div className="page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-1">Marketplace</p>
          <div className="flex items-center gap-3">
            <h1 className="page-title">Open Tasks</h1>
            {!loading && (
              <span className="badge badge-neutral num font-mono">{tasks.length}</span>
            )}
          </div>
          <p className="text-sm text-muted mt-1">
            All tasks listed below are funded in escrow and ready for enrollment.
          </p>
        </div>
        <Link to="/post-task" className="btn btn-primary btn-sm self-start sm:self-auto">
          <FaPlus size={11} /> Post a Task
        </Link>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-xs" />
          <input
            type="text"
            placeholder="Search by title or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 pr-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                searchRef.current = '';
                fetchTasks('');
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer"
            >
              <FaTimes size={12} />
            </button>
          )}
        </div>
        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-7">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                if (cat !== category) {
                  setLoading(true);
                  setCategory(cat);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-foreground text-background'
                  : 'bg-surface border border-border text-muted hover:text-foreground hover:border-border-strong'
              }`}
            >
              {cat === 'all' ? 'All Categories' : formatCategory(cat)}
            </button>
          );
        })}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="card p-5 space-y-3">
              <div className="skeleton h-5 w-20" />
              <div className="skeleton h-5 w-3/4" />
              <div className="skeleton h-10 w-full" />
              <div className="skeleton h-6 w-1/2" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p className="text-base font-semibold text-foreground mb-1">No matching tasks found</p>
          <p className="text-sm text-muted mb-5">
            Try another keyword or clear your category filter to see all open tasks.
          </p>
          {(search || category !== 'all') && (
            <button type="button" onClick={handleClear} className="btn btn-secondary btn-sm">
              Reset Filters
            </button>
          )}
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
