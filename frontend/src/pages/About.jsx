import { Link } from 'react-router-dom';
import { FaArrowRight, FaUniversity, FaMapMarkerAlt, FaGraduationCap } from 'react-icons/fa';
import { getInitials } from '../utils/format';

const teamMembers = [
  { name: 'Pradeep Bhandari', roll: 'PAS080BCT028' },
  { name: 'Sahan Timilsina', roll: 'PAS080BCT039' },
  { name: 'Santosh Regmi', roll: 'PAS080BCT041' },
  { name: 'Suyog Ghimire', roll: 'PAS080BCT048' },
];

const pillars = [
  {
    num: '01',
    title: 'Escrow-First Funding',
    text: 'Every posted task locks its full reward pool upfront. Approved submissions pay out immediately, while rejected or expired slots refund automatically.',
  },
  {
    num: '02',
    title: 'KYC & ID Verification',
    text: 'Requesters verify their identity with a government-issued ID before depositing funds or publishing tasks, keeping the marketplace accountable.',
  },
  {
    num: '03',
    title: 'Structured Proof Review',
    text: 'Workers enroll before deadlines, submit text summaries and file attachments, and track review outcomes with mandatory rejection reasons.',
  },
  {
    num: '04',
    title: 'Local Payment Workflow',
    text: 'Built around Nepal’s payment ecosystem with bank-transfer deposits and eSewa/Khalti withdrawals starting from Rs. 20.',
  },
];

const techStack = [
  'React 19',
  'Vite',
  'Tailwind CSS v4',
  'Node.js',
  'Express 5',
  'MongoDB & Mongoose',
  'JWT Auth',
  'Cloudinary',
];

const About = () => {
  return (
    <div>
      {/* Editorial Intro */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow mb-2">About SajiloKaam</p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1] mb-5">
              A Microtask Crowdsourcing Platform built for clarity and trust.
            </h1>
            <p className="text-base sm:text-lg text-muted leading-relaxed">
              SajiloKaam enables verified requesters to break small digital jobs — surveys, data
              entry, testing, content reviews, and design checks — into scoped microtasks while
              giving workers a transparent, escrow-protected way to earn and withdraw locally.
            </p>
          </div>
        </div>
      </section>

      <div className="page space-y-16">
        {/* Academic Submission Card */}
        <section className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 card-ink p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ink-surface border border-ink-border text-xs font-mono text-emerald-400 mb-5">
                Minor Project · III Year BCT
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink-foreground tracking-tight mb-3">
                SajiloKaam: A Microtask Crowdsourcing Platform
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Developed in partial fulfillment of the requirements for the III year of the
                Bachelor’s degree in Computer Engineering.
              </p>
            </div>

            <div className="pt-6 mt-8 border-t border-ink-border grid sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-start gap-2.5">
                <FaUniversity className="text-emerald-400 mt-0.5 shrink-0" size={14} />
                <div>
                  <p className="text-ink-muted uppercase tracking-wider font-semibold text-[10px]">
                    Submitted To
                  </p>
                  <p className="text-ink-foreground font-medium mt-0.5 leading-snug">
                    Department of Electronics and Computer Engineering
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <FaMapMarkerAlt className="text-emerald-400 mt-0.5 shrink-0" size={14} />
                <div>
                  <p className="text-ink-muted uppercase tracking-wider font-semibold text-[10px]">
                    Institution
                  </p>
                  <p className="text-ink-foreground font-medium mt-0.5 leading-snug">
                    Pashchimanchal Campus
                    <span className="block text-ink-muted font-normal">Pokhara, Nepal</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 card p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                <FaGraduationCap className="text-primary" size={14} />
                Technical Stack
              </div>
              <p className="text-sm text-muted leading-relaxed mb-5">
                Architected as a full-stack web application with atomic escrow accounting, role-based
                access control, automated deadline settlement, and cloud media storage.
              </p>
              <div className="flex flex-wrap gap-2">
                {techStack.map((item) => (
                  <span key={item} className="badge badge-neutral font-mono text-[11px]">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-border flex items-center justify-between gap-3">
              <span className="text-xs text-muted">Explore the live platform</span>
              <Link to="/tasks" className="btn btn-primary btn-sm">
                Browse Tasks <FaArrowRight size={11} />
              </Link>
            </div>
          </div>
        </section>

        {/* Project Team / Submitted By */}
        <section>
          <div className="mb-6">
            <p className="eyebrow mb-1">Submitted By</p>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Project Team</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {teamMembers.map((member) => (
              <div key={member.roll} className="card p-5 flex items-center gap-3.5">
                <div className="grid place-items-center w-11 h-11 rounded-full bg-primary-soft text-primary-soft-foreground font-bold text-sm shrink-0">
                  {getInitials(member.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">{member.name}</h3>
                  <p className="text-xs font-mono text-muted num mt-0.5">{member.roll}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Platform Design Pillars */}
        <section>
          <div className="max-w-xl mb-8">
            <p className="eyebrow mb-1">Design Principles</p>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">
              How the platform protects both sides.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {pillars.map((pillar) => (
              <div key={pillar.num} className="pt-5 border-t border-border">
                <span className="font-mono text-xs font-semibold text-primary">{pillar.num}</span>
                <h3 className="text-base font-semibold text-foreground mt-2 mb-2">{pillar.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{pillar.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
