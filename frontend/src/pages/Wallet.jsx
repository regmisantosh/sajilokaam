import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  FaArrowDown,
  FaArrowUp,
  FaCopy,
  FaCheck,
  FaTimes,
  FaExclamationTriangle,
} from 'react-icons/fa';
import { useAuth } from '../context/useAuth';
import FileDropzone from '../components/FileDropzone';
import { formatRs, formatDate } from '../utils/format';

const txBadge = {
  approved: 'badge-success',
  rejected: 'badge-danger',
  pending: 'badge-warning',
};

const BANK_ACCOUNT = '01201012345678';

const Wallet = () => {
  const { user, refreshUser } = useAuth();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePanel, setActivePanel] = useState(null); // null | 'deposit' | 'withdraw'
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('eSewa');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchWallet = useCallback(async () => {
    try {
      const { data } = await api.get('/wallet');
      setBalance(data.balance);
      setTransactions(data.transactions);
    } catch {
      toast.error('Failed to load wallet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data } = await api.get('/wallet');
        if (!cancelled) {
          setBalance(data.balance);
          setTransactions(data.transactions);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load wallet');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const openPanel = (panel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
    setAmount('');
    setProofFile(null);
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(BANK_ACCOUNT);
      setCopied(true);
      toast.success('Account number copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy');
    }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      return toast.error('Please upload your payment proof');
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('amount', Number(amount));
      formData.append('paymentMode', 'BankTransfer');
      formData.append('proof', proofFile);
      await api.post('/wallet/deposit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Deposit request submitted for admin review!');
      setActivePanel(null);
      setAmount('');
      setProofFile(null);
      fetchWallet();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Deposit request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/wallet/withdraw', {
        amount: Number(amount),
        remarks: `Payment via ${paymentMode}`,
      });
      toast.success('Withdrawal request submitted!');
      setActivePanel(null);
      setAmount('');
      setPaymentMode('eSewa');
      refreshUser().catch(() => {});
      fetchWallet();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Withdrawal request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const totalEarned = transactions
    .filter((tx) => tx.type === 'earning' && tx.status === 'approved')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const pendingCount = transactions.filter((tx) => tx.status === 'pending').length;

  return (
    <div className="page-narrow max-w-4xl">
      <div className="mb-6">
        <p className="eyebrow mb-1">Finances</p>
        <h1 className="page-title">Wallet &amp; Ledger</h1>
        <p className="text-sm text-muted mt-1">
          Deposit funds to post tasks or withdraw your approved earnings.
        </p>
      </div>

      {/* Crisp Dark-Ink Balance Card */}
      <div className="card-ink p-6 sm:p-8 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
              Available Balance
            </p>
            {loading ? (
              <div className="h-10 w-40 rounded-lg bg-white/10 animate-pulse mt-2" />
            ) : (
              <p className="text-4xl font-bold text-ink-foreground font-mono num mt-1.5">
                {formatRs(balance)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => openPanel('deposit')}
              disabled={!user?.isVerified}
              title={!user?.isVerified ? 'Verify your account to deposit' : ''}
              className="btn bg-white text-neutral-900 hover:bg-neutral-100 btn-sm sm:px-4 sm:py-2.5"
            >
              <FaArrowDown size={11} /> Deposit
            </button>
            <button
              onClick={() => openPanel('withdraw')}
              className="btn bg-ink-surface text-ink-foreground border border-ink-border hover:bg-white/10 btn-sm sm:px-4 sm:py-2.5"
            >
              <FaArrowUp size={11} /> Withdraw
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 mt-6 border-t border-ink-border text-xs">
          <div>
            <p className="text-ink-muted">Total Earned</p>
            <p className="text-sm font-semibold text-emerald-400 font-mono num mt-0.5">
              {formatRs(totalEarned)}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">Pending Requests</p>
            <p className="text-sm font-semibold text-ink-foreground font-mono num mt-0.5">
              {pendingCount}
            </p>
          </div>
          {!user?.isVerified && (
            <div className="col-span-2 sm:col-span-1">
              <p className="text-ink-muted">Deposit Access</p>
              <Link
                to="/verify"
                className="text-sm font-semibold text-amber-300 hover:underline inline-block mt-0.5"
              >
                Verify account &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Deposit Form Panel */}
      {activePanel === 'deposit' && (
        <div className="card p-6 sm:p-7 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="section-title">Request Deposit</h2>
              <p className="text-xs text-muted mt-0.5">
                Transfer via bank and upload your receipt for admin approval.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-2"
              aria-label="Close deposit panel"
            >
              <FaTimes size={14} />
            </button>
          </div>

          <form onSubmit={handleDeposit} className="space-y-4">
            {/* Bank transfer details box */}
            <div className="rounded-xl border border-border bg-surface-2/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                Bank Transfer Details
              </p>
              <div className="grid sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted">Account Name</p>
                  <p className="font-semibold text-foreground">SajiloKaam</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Bank Name</p>
                  <p className="font-semibold text-foreground">NABIL BANK LIMITED</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Account Number</p>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-foreground num">{BANK_ACCOUNT}</span>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="p-1 rounded text-muted hover:text-primary transition cursor-pointer"
                      title="Copy account number"
                    >
                      {copied ? <FaCheck size={12} className="text-primary" /> : <FaCopy size={12} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="deposit-amount" className="label">Amount (Rs.)</label>
                <input
                  id="deposit-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onWheel={(e) => e.target.blur()}
                  className="input font-mono num"
                  placeholder="Min. 100"
                  min="100"
                  required
                />
              </div>
              <div>
                <label className="label">Payment Mode</label>
                <input type="text" value="Bank Transfer" readOnly className="input bg-surface-2/60 cursor-default" />
              </div>
            </div>

            <div>
              <label className="label">Payment Proof</label>
              <FileDropzone file={proofFile} onChange={setProofFile} required />
            </div>

            <div className="alert alert-warning flex items-start gap-2.5 text-xs">
              <FaExclamationTriangle className="mt-0.5 shrink-0" />
              <span>
                Only transfers from your own bank account with matching legal name are accepted.
                Third-party transfers will <strong>not</strong> be verified.
              </span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Submitting...' : 'Submit Deposit Request'}
              </button>
              <button type="button" onClick={() => setActivePanel(null)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Withdraw Form Panel */}
      {activePanel === 'withdraw' && (
        <div className="card p-6 sm:p-7 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="section-title">Request Withdrawal</h2>
              <p className="text-xs text-muted mt-0.5">
                Payouts are processed to your registered eSewa or Khalti number.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-2"
              aria-label="Close withdraw panel"
            >
              <FaTimes size={14} />
            </button>
          </div>

          <form onSubmit={handleWithdraw} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="withdraw-amount" className="label">Amount (Rs.)</label>
                <input
                  id="withdraw-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onWheel={(e) => e.target.blur()}
                  className="input font-mono num"
                  placeholder="Min. 20"
                  min="20"
                  max={balance}
                  required
                />
                <p className="text-xs text-muted mt-1 num">
                  Available: {formatRs(balance)} · Min. Rs. 20
                </p>
              </div>
              <div>
                <label htmlFor="withdraw-mode" className="label">Payout Wallet</label>
                <select
                  id="withdraw-mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="select"
                  required
                >
                  <option value="eSewa">eSewa</option>
                  <option value="Khalti">Khalti</option>
                </select>
              </div>
            </div>

            <p className="text-xs text-muted leading-relaxed bg-surface-2/70 border border-border rounded-xl p-3.5">
              Make sure your registered phone number and legal name match your {paymentMode} KYC
              details exactly; mismatched requests are rejected and refunded to your balance.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button type="submit" disabled={submitting || balance < 20} className="btn btn-primary">
                {submitting ? 'Submitting...' : 'Submit Withdrawal'}
              </button>
              <button type="button" onClick={() => setActivePanel(null)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction Ledger */}
      <div className="table-wrap">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="section-title text-base">Transaction History</h2>
          <span className="text-xs text-muted font-mono num">{transactions.length} entries</span>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton h-10 w-full" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">No transactions recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Remarks</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const isCredit = ['deposit', 'earning'].includes(tx.type);
                  return (
                    <tr key={tx._id}>
                      <td className="font-medium capitalize text-foreground whitespace-nowrap">
                        {tx.type.replace('_', ' ')}
                      </td>
                      <td className="text-muted max-w-[260px] truncate">{tx.remarks || '—'}</td>
                      <td>
                        <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="text-muted whitespace-nowrap text-xs">
                        {formatDate(tx.createdAt)}
                      </td>
                      <td
                        className={`text-right font-mono font-semibold num whitespace-nowrap ${
                          isCredit ? 'text-success' : 'text-foreground'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatRs(tx.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;
