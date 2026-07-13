import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Renders its children only for logged-in users. Guests get a message
// prompting them to log in or register instead of the protected page.
const LockedForGuests = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="card p-8 text-center">
          <h1 className="section-title mb-2">Sign in to start earning</h1>
          <p className="text-muted mb-6">
            Browse available tasks, enroll, and get paid, all from your account.<br/>
            Create an account or log in to see what's available!
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="btn btn-primary">Login</Link>
            <Link to="/register" className="btn btn-secondary">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default LockedForGuests;
