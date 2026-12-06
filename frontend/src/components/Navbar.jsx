import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useState } from 'react';
import { FaBars, FaTimes, FaWallet, FaMoon, FaSun, FaSignOutAlt, FaShieldAlt } from 'react-icons/fa';
import { formatRs, getInitials } from '../utils/format';

const navLinkClass = ({ isActive }) =>
  `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
    isActive
      ? 'bg-surface-2 text-foreground font-semibold'
      : 'text-muted hover:text-foreground hover:bg-surface-2/60'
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
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-surface-2 transition cursor-pointer"
    >
      {dark ? <FaSun size={15} /> : <FaMoon size={15} />}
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
        { to: '/tasks', label: 'Browse' },
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/my-tasks', label: 'My Tasks' },
        { to: '/post-task', label: 'Post Task' },
        { to: '/about', label: 'About' },
      ]
    : [
        { to: '/tasks', label: 'Browse Tasks' },
        { to: '/about', label: 'About' },
      ];

  return (
    <header className="sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* Left: Brand + Primary Nav */}
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-foreground font-display"
            >
              <img
                src="/brand/logo.svg"
                alt="SajiloKaam"
                className="w-8 h-8 rounded-lg object-cover border border-border/60"
              />
              <span>SajiloKaam</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} className={navLinkClass}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: Utilities & Account */}
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <NavLink
                  to="/wallet"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold num border transition ${
                      isActive
                        ? 'bg-primary-soft border-primary/30 text-primary-soft-foreground'
                        : 'bg-surface-2/70 border-border text-foreground hover:border-border-strong'
                    }`
                  }
                >
                  <FaWallet className="text-primary" size={12} />
                  <span>{formatRs(user.walletBalance ?? 0)}</span>
                </NavLink>

                {user.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                        isActive
                          ? 'bg-warning text-white'
                          : 'bg-warning-soft text-warning-foreground hover:opacity-85'
                      }`
                    }
                  >
                    <FaShieldAlt size={11} />
                    Admin
                  </NavLink>
                )}

                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border text-sm font-medium transition ${
                      isActive
                        ? 'border-primary/40 bg-primary-soft/50 text-foreground'
                        : 'border-border bg-surface hover:bg-surface-2 text-foreground'
                    }`
                  }
                >
                  <span className="grid place-items-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
                    {getInitials(user.name)}
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-medium">{user.name}</span>
                </NavLink>

                <div className="h-5 w-px bg-border mx-0.5" />
                <ThemeToggle />
                <button
                  onClick={handleLogout}
                  title="Log out"
                  aria-label="Log out"
                  className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger-soft transition cursor-pointer"
                >
                  <FaSignOutAlt size={15} />
                </button>
              </>
            ) : (
              <>
                <ThemeToggle />
                <NavLink to="/login" className="btn btn-ghost btn-sm">
                  Log in
                </NavLink>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <button
              className="p-2 rounded-lg text-foreground hover:bg-surface-2 transition"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
            >
              {isOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {isOpen && (
          <div className="md:hidden border-t border-border py-3 space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-surface-2 text-foreground font-semibold' : 'text-muted hover:bg-surface-2/60'
                  }`
                }
                onClick={() => setIsOpen(false)}
              >
                {l.label}
              </NavLink>
            ))}

            {user ? (
              <div className="pt-2 mt-2 border-t border-border space-y-1">
                <Link
                  to="/wallet"
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-foreground hover:bg-surface-2"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="flex items-center gap-2 text-muted">
                    <FaWallet size={13} className="text-primary" /> Wallet
                  </span>
                  <span className="font-semibold num">{formatRs(user.walletBalance ?? 0)}</span>
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-warning-foreground bg-warning-soft/60"
                    onClick={() => setIsOpen(false)}
                  >
                    <FaShieldAlt size={12} /> Admin Panel
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="block px-3 py-2 rounded-lg text-sm text-muted hover:bg-surface-2 hover:text-foreground"
                  onClick={() => setIsOpen(false)}
                >
                  Profile ({user.name})
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-danger hover:bg-danger-soft"
                >
                  Log out
                </button>
              </div>
            ) : (
              <div className="pt-2 mt-2 border-t border-border flex gap-2">
                <Link
                  to="/login"
                  className="btn btn-secondary btn-sm flex-1"
                  onClick={() => setIsOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-sm flex-1"
                  onClick={() => setIsOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
