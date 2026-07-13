import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const txBadge = { approved: 'badge-success', rejected: 'badge-danger', pending: 'badge-warning' };

const Wallet = () => {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      const { data } = await api.get('/wallet');
      setBalance(data.balance);
      setTransactions(data.transactions);
    } catch (error) {
      toast.error('Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/wallet/deposit', { amount: Number(amount), remarks });
      toast.success('Deposit request submitted!');
      setShowDeposit(false);
      setAmount('');
      setRemarks('');
      fetchWallet();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/wallet/withdraw', { amount: Number(amount), remarks });
      toast.success('Withdrawal request submitted!');
      setShowWithdraw(false);
      setAmount('');
      setRemarks('');
      fetchWallet();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="page-title mb-6">My Wallet</h1>

      {/* Balance Card */}
      <div className="card border-0 bg-gradient-to-br from-primary to-emerald-700 dark:from-emerald-700 dark:to-emerald-900 text-white p-8 mb-8">
        <p className="text-sm opacity-80">Available Balance</p>
        <p className="text-4xl font-bold mt-2">Rs. {balance}</p>
        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => { setShowDeposit(true); setShowWithdraw(false); }}
            disabled={!user?.isVerified}
            title={!user?.isVerified ? 'Verify your account to deposit' : ''}
            className="btn bg-white text-primary hover:bg-emerald-50 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <FaArrowDown /> Deposit
          </button>
          <button
            onClick={() => { setShowWithdraw(true); setShowDeposit(false); }}
            className="btn border-2 border-white/70 text-white hover:bg-white/10"
          >
            <FaArrowUp /> Withdraw
          </button>
        </div>
        {!user?.isVerified && (
          <p className="text-sm opacity-90 mt-4">
            <Link to="/verify" className="underline font-medium">Verify your account</Link> to deposit funds.
          </p>
        )}
      </div>

      {/* Deposit Form */}
      {showDeposit && (
        <div className="card p-6 mb-6">
          <h2 className="section-title mb-4">Request Deposit</h2>
          <form onSubmit={handleDeposit} className="space-y-4">
            <div>
              <label className="label">Amount (Rs.)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} onWheel={(e) => e.target.blur()} className="input" min="1" required />
            </div>
            <div>
              <label className="label">Remarks (optional)</label>
              <input type="text" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="input" placeholder="Payment reference, etc." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
              <button type="button" onClick={() => setShowDeposit(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Withdraw Form */}
      {showWithdraw && (
        <div className="card p-6 mb-6">
          <h2 className="section-title mb-4">Request Withdrawal</h2>
          <form onSubmit={handleWithdraw} className="space-y-4">
            <div>
              <label className="label">Amount (Rs.)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} onWheel={(e) => e.target.blur()} className="input" min="1" max={balance} required />
            </div>
            <div>
              <label className="label">Remarks (optional)</label>
              <input type="text" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="input" placeholder="Bank account, etc." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn btn-danger">
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
              <button type="button" onClick={() => setShowWithdraw(false)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction History */}
      <div className="card p-6">
        <h2 className="section-title mb-4">Transaction History</h2>
        {transactions.length === 0 ? (
          <p className="text-muted text-center py-6">No transactions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="py-2 font-medium">Type</th>
                  <th className="py-2 font-medium">Amount</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Remarks</th>
                  <th className="py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id} className="border-b border-border last:border-0">
                    <td className="py-3 capitalize text-foreground">{tx.type.replace('_', ' ')}</td>
                    <td className={`py-3 font-medium ${
                      ['deposit', 'earning'].includes(tx.type) ? 'text-success' : 'text-danger'
                    }`}>
                      {['deposit', 'earning'].includes(tx.type) ? '+' : '-'}Rs. {tx.amount}
                    </td>
                    <td className="py-3">
                      <span className={`badge ${txBadge[tx.status] || 'badge-neutral'}`}>{tx.status}</span>
                    </td>
                    <td className="py-3 text-muted">{tx.remarks}</td>
                    <td className="py-3 text-muted">{new Date(tx.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;
