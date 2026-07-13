import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { FaBars, FaTimes, FaWallet, FaMoon, FaSun } from 'react-icons/fa';

const navLinkClass = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition ${
    isActive ? 'bg-primary-soft text-primary-soft-foreground' : 'text-muted hover:text-foreground hover:bg-surface-2'
  }`;

const ThemeToggle = () => {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    setDark(next);
  };

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-surface-2 transition"
    >
      {dark ? <FaSun size={16} /> : <FaMoon size={16} />}
    </button>
  );
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = user
    ? [
        { to: '/tasks', label: 'Browse Tasks' },
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/my-tasks', label: 'My Tasks' },
        { to: '/post-task', label: 'Post Task' },
      ]
    : [{ to: '/tasks', label: 'Browse Tasks' }];

  return (
    <nav className="sticky top-0 z-40 bg-surface/90 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary text-primary-foreground text-sm font-extrabold">
              SK
            </span>
            SajiloKaam
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navLinkClass}>
                {l.label}
              </NavLink>
            ))}

            {user ? (
              <>
                <NavLink to="/wallet" className={navLinkClass}>
                  <span className="flex items-center gap-1.5">
                    <FaWallet /> Wallet
                  </span>
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" className="px-3 py-2 rounded-lg text-sm font-semibold badge-warning">
                    Admin
                  </NavLink>
                )}
                <NavLink to="/profile" className={navLinkClass}>
                  {user.name}
                </NavLink>
                <ThemeToggle />
                <button onClick={handleLogout} className="btn btn-secondary btn-sm ml-1">
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Login
                </NavLink>
                <ThemeToggle />
                <Link to="/register" className="btn btn-primary btn-sm ml-1">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <button className="p-2 text-foreground" onClick={() => setIsOpen(!isOpen)}>
              {isOpen ? <FaTimes size={22} /> : <FaBars size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pb-4 space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-primary-soft text-primary-soft-foreground' : 'text-muted hover:bg-surface-2'
                  }`
                }
                onClick={() => setIsOpen(false)}
              >
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <>
                <Link to="/wallet" className="block px-3 py-2 rounded-lg text-sm text-muted hover:bg-surface-2" onClick={() => setIsOpen(false)}>Wallet</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="block px-3 py-2 rounded-lg text-sm font-semibold badge-warning" onClick={() => setIsOpen(false)}>Admin</Link>
                )}
                <Link to="/profile" className="block px-3 py-2 rounded-lg text-sm text-muted hover:bg-surface-2" onClick={() => setIsOpen(false)}>{user.name}</Link>
                <button onClick={() => { handleLogout(); setIsOpen(false); }} className="btn btn-secondary btn-sm w-full mt-1">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block px-3 py-2 rounded-lg text-sm text-muted hover:bg-surface-2" onClick={() => setIsOpen(false)}>Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm w-full mt-1" onClick={() => setIsOpen(false)}>Register</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
