import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="border-t border-border bg-surface/60 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/logo.svg"
              alt="SajiloKaam"
              className="w-6 h-6 rounded-md object-cover border border-border/60"
            />
            <span className="font-display font-bold text-sm text-foreground">SajiloKaam</span>
            <span className="text-border">·</span>
            <span className="text-xs text-muted">Escrow-backed microtasks</span>
          </div>

          <div className="flex items-center gap-5 text-xs text-muted">
            <Link to="/about" className="hover:text-foreground transition">About</Link>
            <Link to="/tasks" className="hover:text-foreground transition">Browse Tasks</Link>
            <Link to="/post-task" className="hover:text-foreground transition">Post a Task</Link>
            <Link to="/wallet" className="hover:text-foreground transition">Wallet</Link>
            <span className="text-muted/70">&copy; {new Date().getFullYear()} SajiloKaam</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
