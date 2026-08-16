const Footer = () => {
  return (
    <footer className="bg-surface border-t border-border text-muted py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p className="flex items-center justify-center gap-2 text-lg font-semibold text-foreground">
          <img src="/brand/logo.svg" alt="SajiloKaam" className="w-7 h-7 rounded-lg object-cover" />
          SajiloKaam
        </p>
        <p className="text-sm mt-2">A microtask crowdsourcing platform</p>
        <p className="text-xs mt-4 text-muted/70">
          &copy; {new Date().getFullYear()} SajiloKaam. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
