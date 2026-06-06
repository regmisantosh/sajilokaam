import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaTasks, FaWallet, FaUserShield, FaCheckCircle } from 'react-icons/fa';

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-4">Welcome to SajiloKaam</h1>
          <p className="text-xl mb-8 text-indigo-100">
            Nepal's trusted microjob marketplace. Post tasks, earn money, grow together.
          </p>
          <div className="space-x-4">
            {user ? (
              <Link
                to="/dashboard"
                className="bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block"
                >
                  Get Started
                </Link>
                <Link
                  to="/tasks"
                  className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-indigo-600 transition inline-block"
                >
                  Browse Tasks
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">How SajiloKaam Works</h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="bg-white p-6 rounded-lg shadow text-center">
              <FaUserShield className="text-4xl text-indigo-600 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Sign Up & Verify</h3>
              <p className="text-gray-600 text-sm">Create your account and get verified to unlock all features.</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow text-center">
              <FaTasks className="text-4xl text-indigo-600 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Post or Find Tasks</h3>
              <p className="text-gray-600 text-sm">Post microjobs or browse available tasks to earn money.</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow text-center">
              <FaCheckCircle className="text-4xl text-indigo-600 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Complete & Submit</h3>
              <p className="text-gray-600 text-sm">Enroll in tasks, complete them, and submit your proof of work.</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow text-center">
              <FaWallet className="text-4xl text-indigo-600 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">Get Paid</h3>
              <p className="text-gray-600 text-sm">Earn rewards directly to your wallet and withdraw anytime.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-indigo-600 text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Earning?</h2>
          <p className="text-lg mb-8 text-indigo-100">
            Join thousands of users who are already earning with SajiloKaam.
          </p>
          <Link
            to="/register"
            className="bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block"
          >
            Create Free Account
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
