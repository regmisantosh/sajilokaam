import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import LockedForGuests from './components/LockedForGuests';

import Home from './pages/Home';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TaskList from './pages/TaskList';
import TaskDetail from './pages/TaskDetail';
import PostTask from './pages/PostTask';
import MyTasks from './pages/MyTasks';
import Wallet from './pages/Wallet';
import Profile from './pages/Profile';
import VerifyAccount from './pages/VerifyAccount';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import UserDetail from './pages/admin/UserDetail';
import ManageTasks from './pages/admin/ManageTasks';
import ManageTransactions from './pages/admin/ManageTransactions';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-background text-foreground">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/tasks" element={<LockedForGuests><TaskList /></LockedForGuests>} />
              <Route path="/tasks/:id" element={<LockedForGuests><TaskDetail /></LockedForGuests>} />

              {/* Protected Routes */}
              <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/post-task" element={<PrivateRoute><PostTask /></PrivateRoute>} />
              <Route path="/my-tasks" element={<PrivateRoute><MyTasks /></PrivateRoute>} />
              <Route path="/wallet" element={<PrivateRoute><Wallet /></PrivateRoute>} />
              <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
              <Route path="/verify" element={<PrivateRoute><VerifyAccount /></PrivateRoute>} />

              {/* Admin Routes */}
              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><ManageUsers /></AdminRoute>} />
              <Route path="/admin/users/:id" element={<AdminRoute><UserDetail /></AdminRoute>} />
              <Route path="/admin/tasks" element={<AdminRoute><ManageTasks /></AdminRoute>} />
              <Route path="/admin/transactions" element={<AdminRoute><ManageTransactions /></AdminRoute>} />

              {/* 404 Fallback */}
              <Route
                path="*"
                element={
                  <div className="max-w-md mx-auto px-4 py-20 text-center">
                    <div className="card p-8">
                      <h1 className="page-title mb-2">Page Not Found</h1>
                      <p className="text-muted mb-6">The page you are looking for does not exist.</p>
                      <Link to="/" className="btn btn-primary">Go Home</Link>
                    </div>
                  </div>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--color-surface)',
              color: 'var(--color-foreground)',
              border: '1px solid var(--color-border)',
            },
          }}
        />
      </Router>
    </AuthProvider>
  );
}

export default App;
