const Footer = () => {
  return (
    <footer className="bg-gray-800 text-gray-300 py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p className="text-lg font-semibold text-white">SajiloKaam</p>
        <p className="text-sm mt-1">A microtask crowdsourcing platform</p>
        <p className="text-xs mt-4 text-gray-500">
          &copy; {new Date().getFullYear()} SajiloKaam. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
