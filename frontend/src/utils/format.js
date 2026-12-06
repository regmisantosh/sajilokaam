export const formatRs = (amount) => {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN')}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDeadline = (dateStr) => {
  if (!dateStr) return { label: '—', urgent: false, expired: false };
  const target = new Date(dateStr);
  const now = new Date();
  const diffMs = target - now;
  if (diffMs <= 0) {
    return { label: 'Expired', urgent: true, expired: true };
  }
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) {
    return { label: `${diffHours}h left`, urgent: true, expired: false };
  }
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 3) {
    return { label: `${diffDays}d left`, urgent: true, expired: false };
  }
  return { label: formatDate(dateStr), urgent: false, expired: false };
};

export const formatCategory = (cat) => {
  if (!cat) return 'Other';
  return cat
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
};
