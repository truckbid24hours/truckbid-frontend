'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import {
  Truck, TrendingUp, Trophy, Clock, AlertCircle,
  Loader2, ExternalLink, Calendar, CheckCircle
} from 'lucide-react';

interface Bid {
  id: string;
  amount: number;
  isWinning: boolean;
  timestamp: string;
  auction: {
    id: string;
    status: string;
    listing: {
      title: string;
      make: string;
      model: string;
      basePrice: number;
    };
  };
}

interface Transaction {
  id: string;
  finalPrice: number;
  buyerFee: number;
  paymentStatus: string;
  paymentDeadline: string;
  auction: {
    id: string;
    listing: {
      title: string;
      make: string;
      model: string;
    };
  };
}

function DaysLeft({ deadline }: { deadline: string }) {
  const diff = new Date(deadline).getTime() - Date.now();
  const days = Math.max(0, Math.floor(diff / 86400000));
  const hours = Math.max(0, Math.floor((diff % 86400000) / 3600000));
  const color = days <= 1 ? 'text-red-400' : days <= 3 ? 'text-yellow-400' : 'text-green-400';
  if (days === 0) return <span className={`text-xs font-semibold ${color}`}>{hours}h left</span>;
  return <span className={`text-xs font-semibold ${color}`}>{days}d left</span>;
}

export default function BuyerDashboard() {
  const router = useRouter();
  const [bids, setBids] = useState<Bid[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.fullName || 'Buyer');

    Promise.all([
      api.get('/bids/me').catch(() => ({ data: [] })),
      api.get('/payments/transactions/me').catch(() => ({ data: [] })),
    ])
      .then(([bidsRes, txRes]) => {
        setBids(bidsRes.data);
        setTransactions(txRes.data);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const activeBids = bids.filter((b) => b.auction.status === 'LIVE' || b.auction.status === 'SCHEDULED');
  const wonAuctions = transactions.filter((t) => t.paymentStatus === 'PENDING');
  const completedTx = transactions.filter((t) => t.paymentStatus === 'COMPLETED');

  const stats = [
    { label: 'Active Bids', value: activeBids.length, Icon: TrendingUp, color: 'text-orange-400' },
    { label: 'Won Auctions', value: wonAuctions.length, Icon: Trophy, color: 'text-yellow-400' },
    { label: 'Payment Pending', value: wonAuctions.length, Icon: Clock, color: 'text-red-400' },
    { label: 'Completed', value: completedTx.length, Icon: CheckCircle, color: 'text-green-400' },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Buyer Dashboard</h1>
          <p className="text-white/50 text-sm mt-1">Welcome back, {userName.split(' ')[0]}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, Icon, color }) => (
            <div key={label} className="bg-white/[0.04] border border-white/10 rounded-2xl p-5">
              <Icon size={20} className={`${color} mb-3`} />
              <div className={`text-3xl font-bold ${color}`}>{loading ? '—' : value}</div>
              <div className="text-white/40 text-xs mt-1">{label}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-orange-500" size={28} />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active Bids */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.06] flex items-center gap-3">
                <TrendingUp size={16} className="text-orange-400" />
                <h2 className="font-semibold">My Bids</h2>
                <span className="ml-auto text-white/40 text-sm">{bids.length} total</span>
              </div>

              {bids.length === 0 ? (
                <div className="text-center py-12">
                  <Truck size={36} className="mx-auto mb-3 text-white/20" />
                  <p className="text-white/40 text-sm mb-3">No bids yet.</p>
                  <Link href="/trucks" className="text-orange-400 hover:text-orange-300 text-sm transition-colors">
                    Browse live auctions →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.04]">
                  {bids.map((bid) => {
                    const isWinning = bid.isWinning && bid.auction.status === 'LIVE';
                    const isLost = !bid.isWinning && bid.auction.status === 'COMPLETED';
                    return (
                      <div key={bid.id} className="px-6 py-4 flex items-center gap-4 hover:bg-white/[0.02] transition-colors">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isWinning ? 'bg-green-500/10' : isLost ? 'bg-red-500/10' : 'bg-white/5'
                        }`}>
                          {isWinning ? (
                            <TrendingUp size={18} className="text-green-400" />
                          ) : isLost ? (
                            <AlertCircle size={18} className="text-red-400" />
                          ) : (
                            <Truck size={18} className="text-white/30" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <span className="font-semibold text-sm truncate">{bid.auction.listing.title}</span>
                            {isWinning && (
                              <span className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-full px-2 py-0.5 font-semibold">
                                Winning ↑
                              </span>
                            )}
                            {isLost && (
                              <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-full px-2 py-0.5 font-semibold">
                                Outbid
                              </span>
                            )}
                          </div>
                          <div className="text-white/40 text-xs">
                            {bid.auction.listing.make} {bid.auction.listing.model} ·{' '}
                            {new Date(bid.timestamp).toLocaleString('en-IN')}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className="font-bold text-sm text-orange-400">
                              ₹{bid.amount.toLocaleString('en-IN')}
                            </div>
                            <div className="text-white/30 text-xs capitalize">{bid.auction.status.toLowerCase()}</div>
                          </div>
                          {bid.auction.status === 'LIVE' && (
                            <Link
                              href={`/auction/${bid.auction.id}`}
                              className="flex items-center gap-1 text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-2.5 py-1.5 rounded-lg hover:bg-green-500/20 transition-colors"
                            >
                              <ExternalLink size={12} />
                              Join
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Won Auctions / Payment Due */}
            {wonAuctions.length > 0 && (
              <div className="bg-white/[0.04] border border-orange-500/20 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-orange-500/10 flex items-center gap-3">
                  <Trophy size={16} className="text-yellow-400" />
                  <h2 className="font-semibold">Payment Due</h2>
                  <span className="ml-auto bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                    {wonAuctions.length} pending
                  </span>
                </div>

                <div className="divide-y divide-white/[0.04]">
                  {wonAuctions.map((tx) => (
                    <div key={tx.id} className="px-6 py-4 flex items-center gap-4 hover:bg-white/[0.02] transition-colors">
                      <div className="w-10 h-10 bg-yellow-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Trophy size={18} className="text-yellow-400" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate mb-0.5">{tx.auction.listing.title}</div>
                        <div className="flex items-center gap-3 text-xs text-white/40">
                          <span>{tx.auction.listing.make} {tx.auction.listing.model}</span>
                          <span className="flex items-center gap-1">
                            <Calendar size={10} />
                            Due: {new Date(tx.paymentDeadline).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="font-bold text-orange-400">
                            ₹{(tx.finalPrice + tx.buyerFee).toLocaleString('en-IN')}
                          </div>
                          <DaysLeft deadline={tx.paymentDeadline} />
                        </div>
                        <Link
                          href={`/auction/${tx.auction.id}`}
                          className="flex items-center gap-1 text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg transition-colors font-semibold"
                        >
                          Pay Now
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Completed Transactions */}
            {completedTx.length > 0 && (
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-white/[0.06] flex items-center gap-3">
                  <CheckCircle size={16} className="text-green-400" />
                  <h2 className="font-semibold">Purchased Trucks</h2>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {completedTx.map((tx) => (
                    <div key={tx.id} className="px-6 py-4 flex items-center gap-4">
                      <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Truck size={18} className="text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate">{tx.auction.listing.title}</div>
                        <div className="text-white/40 text-xs">{tx.auction.listing.make} {tx.auction.listing.model}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-400">₹{tx.finalPrice.toLocaleString('en-IN')}</div>
                        <div className="text-white/30 text-xs">Completed</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {bids.length === 0 && transactions.length === 0 && (
              <div className="text-center py-16 border border-white/10 rounded-2xl bg-white/[0.02]">
                <Truck size={48} className="mx-auto mb-4 text-white/20" />
                <p className="text-white/40 mb-4">Start bidding on live truck auctions.</p>
                <Link
                  href="/trucks"
                  className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
                >
                  Browse Auctions
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
