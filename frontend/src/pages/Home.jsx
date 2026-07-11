import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaTasks, FaWallet, FaUserShield, FaCheckCircle, FaArrowRight } from 'react-icons/fa';

const steps = [
  { icon: FaUserShield, title: 'Sign Up & Verify', text: 'Create your account and get verified to unlock all features.' },
  { icon: FaTasks, title: 'Post or Find Tasks', text: 'Post microtasks or browse available tasks to earn money.' },
  { icon: FaCheckCircle, title: 'Complete & Submit', text: 'Enroll in tasks, complete them, and submit your proof of work.' },
  { icon: FaWallet, title: 'Get Paid', text: 'Earn rewards directly to your wallet and withdraw anytime.' },
];

const Home = () => {
  const { user } = useAuth();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-emerald-700 dark:from-emerald-600 dark:to-emerald-900" />
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white,transparent_40%)]" />
        <div className="relative max-w-7xl mx-auto px-4 py-24 text-center text-white">
          <span className="badge bg-white/15 text-white mb-6">Micro-tasks · Real rewards</span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-5">
            Small tasks. <span className="text-emerald-100">Real earnings.</span>
          </h1>
          <p className="text-lg sm:text-xl mb-9 text-emerald-50/90 max-w-2xl mx-auto">
            A microtask crowdsourcing platform. Post tasks, enroll, submit proof, and get paid — all with wallet-protected escrow.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            {user ? (
              <Link to="/dashboard" className="btn bg-white text-primary hover:bg-emerald-50 px-8 py-3">
                Go to Dashboard <FaArrowRight />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn bg-white text-primary hover:bg-emerald-50 px-8 py-3">
                  Get Started <FaArrowRight />
                </Link>
                <Link to="/tasks" className="btn border-2 border-white/70 text-white hover:bg-white/10 px-8 py-3">
                  Browse Tasks
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="page">
          <h2 className="page-title text-center mb-3">How SajiloKaam Works</h2>
          <p className="text-center text-muted mb-12">Four steps from sign-up to payout.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="card card-hover p-6 text-center">
                <div className="grid place-items-center w-12 h-12 mx-auto mb-4 rounded-xl bg-primary-soft text-primary text-xl">
                  <Icon />
                </div>
                <div className="text-xs font-semibold text-muted mb-1">Step {i + 1}</div>
                <h3 className="font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-muted text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="card bg-gradient-to-br from-primary to-emerald-700 dark:from-emerald-700 dark:to-emerald-900 border-0 text-white text-center p-12">
            <h2 className="text-3xl font-bold mb-3">
              {user ? 'Ready to get things done?' : 'Ready to start earning?'}
            </h2>
            <p className="text-lg mb-8 text-emerald-50/90">
              {user ? 'Jump back into your dashboard.' : 'Join the users already earning with SajiloKaam.'}
            </p>
            {user ? (
              <Link to="/dashboard" className="btn bg-white text-primary hover:bg-emerald-50 px-8 py-3">
                Go to Dashboard <FaArrowRight />
              </Link>
            ) : (
              <Link to="/register" className="btn bg-white text-primary hover:bg-emerald-50 px-8 py-3">
                Create Free Account <FaArrowRight />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
