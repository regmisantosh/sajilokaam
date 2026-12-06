import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  FaArrowRight,
  FaCheck,
  FaLock,
  FaShieldAlt,
  FaWallet,
} from 'react-icons/fa';

const workflowSteps = [
  {
    num: '01',
    title: 'Create your account',
    text: 'Register with your legal name and phone number. Workers can browse and earn right away; requesters verify with a government ID.',
  },
  {
    num: '02',
    title: 'Fund or pick a task',
    text: 'Requesters lock the full reward budget in escrow when posting. Workers choose clear, scoped microtasks with upfront payouts.',
  },
  {
    num: '03',
    title: 'Submit proof of work',
    text: 'Enrolled workers complete the brief before the deadline and attach a description or screenshot/PDF proof for review.',
  },
  {
    num: '04',
    title: 'Release & withdraw',
    text: 'Approved submissions credit the worker wallet immediately. Cash out from Rs. 20 via eSewa or Khalti; unused escrow refunds automatically.',
  },
];

const Home = () => {
  const { user } = useAuth();

  return (
    <div>
      {/* Editorial Asymmetric Hero */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface-2 text-xs font-medium text-muted mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Escrow-protected microtasks for Nepal
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-foreground tracking-tight leading-[1.08] mb-5">
                Small tasks completed fast.{' '}
                <span className="text-primary">Payouts locked upfront.</span>
              </h1>

              <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl mb-8">
                SajiloKaam connects verified task posters with real people ready to handle surveys,
                data entry, testing, and content checks — with transparent Rs. rewards held in
                escrow until work is approved.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-10">
                {user ? (
                  <>
                    <Link to="/dashboard" className="btn btn-primary btn-lg">
                      Open Dashboard <FaArrowRight size={13} />
                    </Link>
                    <Link to="/tasks" className="btn btn-secondary btn-lg">
                      Browse Open Tasks
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-primary btn-lg">
                      Start Earning Free <FaArrowRight size={13} />
                    </Link>
                    <Link to="/tasks" className="btn btn-secondary btn-lg">
                      Explore Tasks
                    </Link>
                  </>
                )}
              </div>

              {/* Compact Trust Strip */}
              <div className="grid sm:grid-cols-3 gap-4 pt-6 border-t border-border text-xs text-muted">
                <div className="flex items-center gap-2">
                  <FaLock className="text-primary shrink-0" size={12} />
                  <span>100% upfront escrow</span>
                </div>
                <div className="flex items-center gap-2">
                  <FaWallet className="text-primary shrink-0" size={12} />
                  <span>eSewa &amp; Khalti payouts</span>
                </div>
                <div className="flex items-center gap-2">
                  <FaShieldAlt className="text-primary shrink-0" size={12} />
                  <span>ID-verified requesters</span>
                </div>
              </div>
            </div>

            {/* Right: Architectural Escrow Preview Card */}
            <div className="lg:col-span-5">
              <div className="card p-5 sm:p-6 bg-background/60">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-border">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted">
                      Live Escrow Flow
                    </span>
                    <h2 className="text-sm font-semibold text-foreground mt-0.5">
                      Mobile App Usability Survey
                    </h2>
                  </div>
                  <span className="badge badge-success">Open</span>
                </div>

                <div className="grid grid-cols-3 gap-3 py-4 border-b border-border text-left">
                  <div>
                    <p className="text-[11px] text-muted">Reward</p>
                    <p className="text-base font-bold text-primary num font-mono">Rs. 150</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Slots</p>
                    <p className="text-base font-bold text-foreground num font-mono">12 / 15</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Escrow</p>
                    <p className="text-base font-bold text-foreground num font-mono">Rs. 2,250</p>
                  </div>
                </div>

                {/* Settlement timeline */}
                <div className="pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="grid place-items-center w-5 h-5 rounded-full bg-primary-soft text-primary">
                        <FaCheck size={9} />
                      </span>
                      <span className="text-foreground font-medium">Escrow funded by requester</span>
                    </div>
                    <span className="font-mono text-muted num">Rs. 2,250</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="grid place-items-center w-5 h-5 rounded-full bg-primary-soft text-primary">
                        <FaCheck size={9} />
                      </span>
                      <span className="text-foreground font-medium">Proof submitted &amp; approved</span>
                    </div>
                    <span className="font-mono text-primary font-semibold num">+Rs. 150</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="grid place-items-center w-5 h-5 rounded-full bg-surface-2 border border-border text-muted text-[10px] font-mono">
                        3
                      </span>
                      <span className="text-muted">Unused slots auto-refund on expiry</span>
                    </div>
                    <span className="font-mono text-muted num">Protected</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial 4-Step Process Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-xl mb-12">
          <p className="eyebrow mb-2">How it works</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            Clear rules for both sides of every task.
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {workflowSteps.map((step) => (
            <div key={step.num} className="pt-5 border-t border-border">
              <span className="font-mono text-xs font-semibold text-primary">{step.num}</span>
              <h3 className="text-base font-semibold text-foreground mt-2 mb-2">{step.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dual Audience Split */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid md:grid-cols-2 gap-6">
          {/* For Workers */}
          <div className="card p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="eyebrow mb-2">For Workers</p>
              <h3 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight mb-3">
                Turn spare minutes into real wallet payouts
              </h3>
              <p className="text-sm text-muted leading-relaxed mb-6">
                Pick tasks across surveys, testing, data entry, and design. Know the exact reward
                before you start — no bidding wars.
              </p>
              <ul className="space-y-2.5 text-sm text-foreground mb-8">
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-primary mt-1 shrink-0" size={11} />
                  <span>Rewards are already locked in escrow before you enroll</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-primary mt-1 shrink-0" size={11} />
                  <span>Withdraw anytime from Rs. 20 to your eSewa or Khalti</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-primary mt-1 shrink-0" size={11} />
                  <span>Track every submission status and review note in one view</span>
                </li>
              </ul>
            </div>
            <div>
              <Link to={user ? '/tasks' : '/register'} className="btn btn-secondary">
                {user ? 'Browse Open Tasks' : 'Join as a Worker'} <FaArrowRight size={12} />
              </Link>
            </div>
          </div>

          {/* For Requesters */}
          <div className="card-ink p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-2">
                For Requesters
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-ink-foreground tracking-tight mb-3">
                Distribute work at scale, pay only for approved proof
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed mb-6">
                Define your instructions, set a fixed reward per worker, and review incoming proof
                submissions directly from your dashboard.
              </p>
              <ul className="space-y-2.5 text-sm text-ink-foreground/90 mb-8">
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-emerald-400 mt-1 shrink-0" size={11} />
                  <span>Reject low-quality proof with a note and get instant escrow refund</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-emerald-400 mt-1 shrink-0" size={11} />
                  <span>Close a task early or let it expire — unfilled slots refund automatically</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FaCheck className="text-emerald-400 mt-1 shrink-0" size={11} />
                  <span>Fund your wallet cleanly via bank transfer with admin verification</span>
                </li>
              </ul>
            </div>
            <div>
              <Link
                to={user ? '/post-task' : '/register'}
                className="btn bg-white text-neutral-900 hover:bg-neutral-100"
              >
                {user ? 'Post a New Task' : 'Create Requester Account'} <FaArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
