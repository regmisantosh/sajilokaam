import { NavLink } from 'react-router-dom';

const adminLinks = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/tasks', label: 'Tasks' },
  { to: '/admin/transactions', label: 'Transactions' },
];

const AdminNav = () => (
  <div className="mb-6">
    <nav className="tabs" aria-label="Admin sections">
      {adminLinks.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `tab ${isActive ? 'tab-active' : ''}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  </div>
);

export default AdminNav;
