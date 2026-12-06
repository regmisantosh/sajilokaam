import { Link } from 'react-router-dom';
import { FaLock, FaArrowRight } from 'react-icons/fa';
import { useAuth } from '../context/useAuth';

const LockedForGuests = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-9 w-9" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="card p-8 text-center">
          <div className="grid place-items-center w-11 h-11 rounded-xl bg-primary-soft text-primary mx-auto mb-4">
            <FaLock size={16} />
          </div>
          <h1 className="text-xl font-bold text-foreground tracking-tight mb-2">
            Sign in to explore tasks
          </h1>
          <p className="text-sm text-muted leading-relaxed mb-6">
            Create a free account or log in to browse open microtasks, submit proof of work, and get paid to your wallet.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-2.5">
            <Link to="/login" className="btn btn-primary flex-1">
              Log in <FaArrowRight size={12} />
            </Link>
            <Link to="/register" className="btn btn-secondary flex-1">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default LockedForGuests;
