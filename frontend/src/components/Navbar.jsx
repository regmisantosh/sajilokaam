import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { FaBars, FaTimes, FaWallet } from 'react-icons/fa';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-indigo-600 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="text-2xl font-bold tracking-tight">
            SajiloKaam
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <Link to="/tasks" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
              Browse Tasks
            </Link>

            {user ? (
              <>
                <Link to="/dashboard" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
                  Dashboard
                </Link>
                <Link to="/my-tasks" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
                  My Tasks
                </Link>
                <Link to="/post-task" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
                  Post Task
                </Link>
                <Link to="/wallet" className="hover:bg-indigo-700 px-3 py-2 rounded-md flex items-center gap-1 transition">
                  <FaWallet /> Wallet
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="bg-yellow-500 hover:bg-yellow-600 px-3 py-2 rounded-md transition">
                    Admin
                  </Link>
                )}
                <Link to="/profile" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
                  {user.name}
                </Link>
                <button
                  onClick={handleLogout}
                  className="bg-red-500 hover:bg-red-600 px-3 py-2 rounded-md transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:bg-indigo-700 px-3 py-2 rounded-md transition">
                  Login
                </Link>
                <Link to="/register" className="bg-white text-indigo-600 hover:bg-gray-100 px-4 py-2 rounded-md font-medium transition">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link to="/tasks" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>
              Browse Tasks
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>Dashboard</Link>
                <Link to="/my-tasks" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>My Tasks</Link>
                <Link to="/post-task" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>Post Task</Link>
                <Link to="/wallet" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>Wallet</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="block bg-yellow-500 hover:bg-yellow-600 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>Admin</Link>
                )}
                <Link to="/profile" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>{user.name}</Link>
                <button onClick={() => { handleLogout(); setIsOpen(false); }} className="block w-full text-left bg-red-500 hover:bg-red-600 px-3 py-2 rounded-md">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block hover:bg-indigo-700 px-3 py-2 rounded-md" onClick={() => setIsOpen(false)}>Login</Link>
                <Link to="/register" className="block bg-white text-indigo-600 px-3 py-2 rounded-md font-medium" onClick={() => setIsOpen(false)}>Register</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
