'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getSocket, disconnectSocket } from '@/lib/socket';
import {
  Truck, ArrowLeft, Loader2, AlertTriangle,
  Trophy, Users, TrendingUp, Bell, Clock, Zap
} from 'lucide-react';

interface AuctionDetail {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  listing: {
    title: string;
    make: string;
    model: string;
    location: string;
    basePrice: number;
    seller: { fullName: string; id: string };
  };
  liveState?: {
    highestBid: number;
    timeRemaining: number;
    bidCount: number;
  };
}

interface BidEntry {
  id: string;
  bidderId: string;
  amount: number;
  ts: number;
  isMine?: boolean;
}

interface AuctionWinner {
  winnerId: string | null;
  finalPrice: number;
  message: string;
}

function formatTime(secs: number): string {
  if (secs <= 0) return '00:00:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function AuctionRoomPage() {
  const params = useParams();
  const router = useRouter();
  const auctionId = params.id as string;

  const [auction, setAuction] = useState<AuctionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [canBid, setCanBid] = useState(false);

  const [highestBid, setHighestBid] = useState(0);
  const [bidCount, setBidCount] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [bidFeed, setBidFeed] = useState<BidEntry[]>([]);

  const [bidInput, setBidInput] = useState('');
  const [bidError, setBidError] = useState('');
  const [bidSuccess, setBidSuccess] = useState('');
  const [outbidAlert, setOutbidAlert] = useState('');
  const [extensionMsg, setExtensionMsg] = useState('');
  const [winner, setWinner] = useState<AuctionWinner | null>(null);
  const [payingEmd, setPayingEmd] = useState(false);

  const userId = useRef<string>('');
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) {
      try { userId.current = JSON.parse(raw).id || ''; } catch { /* */ }
    }

    api
      .get(`/auctions/${auctionId}`)
      .then((r) => {
        setAuction(r.data);
        if (r.data.liveState) {
          setHighestBid(r.data.liveState.highestBid);
          setBidCount(r.data.liveState.bidCount);
          setTimeRemaining(r.data.liveState.timeRemaining);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [auctionId]);

  // Connect socket after auction is loaded
  useEffect(() => {
    if (!auction) return;
    if (auction.status !== 'LIVE') return;

    const socket = getSocket();

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_auction', { auctionId, userId: userId.current });
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('auction_state', (data: { highestBid: number; timeRemaining: number; bidCount: number; canBid: boolean }) => {
      setHighestBid(data.highestBid);
      setTimeRemaining(data.timeRemaining);  // initial value from server
      setBidCount(data.bidCount);
      setCanBid(data.canBid);
      // No client-side interval — timer is driven entirely by server 'tick' events
    });

    socket.on('tick', (data: { timeRemaining: number }) => {
      setTimeRemaining(data.timeRemaining);
    });

    socket.on('bid_update', (data: { newHighestBid: number; bidCount: number; timeRemaining: number; bidderId: string }) => {
      setHighestBid(data.newHighestBid);
      setBidCount(data.bidCount);
      setTimeRemaining(data.timeRemaining);
      setBidFeed((prev) => [
        { id: `${Date.now()}`, bidderId: data.bidderId, amount: data.newHighestBid, ts: Date.now() },
        ...prev.slice(0, 49),
      ]);
    });

    socket.on('bid_success', (data: { amount: number; message: string }) => {
      setBidSuccess(data.message);
      setBidInput('');
      setBidFeed((prev) => [
        { id: `mine_${Date.now()}`, bidderId: 'You', amount: data.amount, ts: Date.now(), isMine: true },
        ...prev.slice(0, 49),
      ]);
      setTimeout(() => setBidSuccess(''), 3000);
    });

    socket.on('bid_error', (data: { message: string }) => {
      setBidError(data.message);
      setTimeout(() => setBidError(''), 4000);
    });

    socket.on('outbid_alert', (data: { newHighestBid: number; message: string }) => {
      setOutbidAlert(data.message);
      setHighestBid(data.newHighestBid);
      setTimeout(() => setOutbidAlert(''), 5000);
    });

    socket.on('auction_extended', (data: { newTimeRemaining: number; extensionCount: number; message: string }) => {
      setTimeRemaining(data.newTimeRemaining);  // server sets new time, ticks will follow
      setExtensionMsg(data.message);
      setTimeout(() => setExtensionMsg(''), 5000);
    });

    socket.on('auction_ended', (data: AuctionWinner) => {
      setWinner(data);
      setTimeRemaining(0);
    });

    if (!socket.connected) socket.connect();

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('auction_state');
      socket.off('tick');
      socket.off('bid_update');
      socket.off('bid_success');
      socket.off('bid_error');
      socket.off('outbid_alert');
      socket.off('auction_extended');
      socket.off('auction_ended');
      disconnectSocket();
    };
  }, [auction, auctionId]);

  // Auto-scroll bid feed
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [bidFeed]);

  const handlePayEmd = async () => {
    if (!userId.current) { router.push('/login'); return; }
    setPayingEmd(true);
    try {
      await api.post(`/auctions/${auctionId}/emd`, {
        razorpayPayId: `sim_emd_${Date.now()}`,
      });
      setCanBid(true);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setBidError(msg || 'EMD payment failed. Please try again.');
      setTimeout(() => setBidError(''), 4000);
    } finally {
      setPayingEmd(false);
    }
  };

  const placeBid = () => {
    const amount = parseFloat(bidInput);
    if (!amount || amount <= highestBid) {
      setBidError(`Bid must be above ₹${highestBid.toLocaleString('en-IN')}`);
      setTimeout(() => setBidError(''), 3000);
      return;
    }
    if (!userId.current) { router.push('/login'); return; }
    const socket = getSocket();
    socket.emit('place_bid', { auctionId, userId: userId.current, amount });
  };

  const urgentColor = timeRemaining <= 300 ? 'text-red-400' : timeRemaining <= 600 ? 'text-yellow-400' : 'text-white';

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center">
        <Loader2 className="animate-spin text-orange-500" size={36} />
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle size={48} className="mx-auto mb-4 text-red-400" />
          <p className="text-white/50">Auction not found.</p>
          <Link href="/trucks" className="mt-4 inline-block text-orange-400 hover:text-orange-300 text-sm">
            ← Back to trucks
          </Link>
        </div>
      </div>
    );
  }

  // Auction ended screen — winner / loser / no bids
  if (winner) {
    const isWinner = !!winner.winnerId && winner.winnerId === userId.current;
    const noBids = !winner.winnerId;

    return (
      <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center px-6">
        <div className="text-center max-w-md w-full">
          {isWinner ? (
            <>
              <div className="w-24 h-24 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trophy size={48} className="text-green-400" />
              </div>
              <h1 className="text-4xl font-black mb-2 text-green-400">🏆 You Won!</h1>
              <p className="text-white/60 mb-5">Congratulations! You are the winning bidder.</p>
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 mb-4">
                <div className="text-orange-400 text-3xl font-black">
                  ₹{winner.finalPrice.toLocaleString('en-IN')}
                </div>
                <div className="text-white/40 text-sm mt-1">Your Winning Bid</div>
              </div>
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 mb-6">
                <p className="text-green-400 text-sm font-semibold">⏰ Complete payment within 7 days to confirm purchase</p>
              </div>
              <Link
                href="/dashboard/buyer"
                className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-8 py-3 rounded-xl font-bold transition-colors text-lg"
              >
                Pay Now →
              </Link>
            </>
          ) : noBids ? (
            <>
              <div className="w-24 h-24 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Truck size={48} className="text-white/20" />
              </div>
              <h1 className="text-3xl font-bold mb-3 text-white/70">Auction Ended</h1>
              <p className="text-white/50 mb-6">This auction ended with no bids.</p>
              <Link
                href="/trucks"
                className="inline-block border border-white/20 hover:border-white/40 text-white/60 hover:text-white px-6 py-3 rounded-xl font-semibold transition-colors"
              >
                Browse Other Auctions
              </Link>
            </>
          ) : (
            <>
              <div className="w-24 h-24 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trophy size={48} className="text-white/20" />
              </div>
              <h1 className="text-3xl font-bold mb-3">Auction Ended</h1>
              <p className="text-white/60 mb-3">You did not win this auction.</p>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 mb-4">
                <p className="text-blue-400 text-sm font-semibold">
                  💙 Your EMD deposit will be refunded within 24 hours
                </p>
              </div>
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 mb-6">
                <div className="text-orange-400 text-2xl font-bold">
                  ₹{winner.finalPrice.toLocaleString('en-IN')}
                </div>
                <div className="text-white/40 text-sm">Final Sale Price</div>
              </div>
              <Link
                href="/trucks"
                className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-semibold transition-colors"
              >
                Browse Other Auctions
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const isNotStarted = auction.status === 'SCHEDULED';

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white flex flex-col">
      {/* Top Bar */}
      <div className="border-b border-white/10 px-6 py-3 flex items-center justify-between bg-[#0A0A0F]/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link href="/trucks" className="text-white/40 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-bold text-sm leading-tight truncate max-w-xs">{auction.listing.title}</h1>
            <p className="text-white/40 text-xs">{auction.listing.make} {auction.listing.model} · {auction.listing.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className={`w-2 h-2 rounded-full inline-block ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            <span className={connected ? 'text-green-400' : 'text-red-400'}>
              {connected ? 'Live' : 'Connecting...'}
            </span>
          </div>
          {auction.status === 'LIVE' && (
            <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse inline-block" />
              <span className="text-red-400 text-xs font-semibold uppercase tracking-wide">Live</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 grid lg:grid-cols-3 gap-0 max-w-7xl mx-auto w-full">

        {/* Main Area */}
        <div className="lg:col-span-2 p-6 space-y-4">

          {/* Alerts */}
          {outbidAlert && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 animate-pulse">
              <Bell size={18} className="text-red-400 shrink-0" />
              <p className="text-red-300 text-sm font-semibold">{outbidAlert}</p>
            </div>
          )}
          {bidSuccess && (
            <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3">
              <Zap size={18} className="text-green-400 shrink-0" />
              <p className="text-green-300 text-sm font-semibold">{bidSuccess}</p>
            </div>
          )}
          {extensionMsg && (
            <div className="flex items-center gap-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-4 py-3">
              <Clock size={18} className="text-yellow-400 shrink-0" />
              <p className="text-yellow-300 text-sm font-semibold">{extensionMsg}</p>
            </div>
          )}
          {bidError && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
              <AlertTriangle size={18} className="text-red-400 shrink-0" />
              <p className="text-red-300 text-sm">{bidError}</p>
            </div>
          )}

          {isNotStarted ? (
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-12 text-center">
              <Clock size={48} className="mx-auto mb-4 text-white/30" />
              <h2 className="text-xl font-bold mb-2">Auction Not Started</h2>
              <p className="text-white/40 text-sm mb-2">Scheduled for:</p>
              <p className="text-orange-400 font-semibold">
                {new Date(auction.scheduledStart).toLocaleString('en-IN')}
              </p>
            </div>
          ) : (
            <>
              {/* Countdown */}
              <div className={`bg-white/[0.04] border rounded-2xl p-8 text-center ${
                timeRemaining <= 300 ? 'border-red-500/30 bg-red-500/5' : 'border-white/10'
              }`}>
                <div className="text-white/40 text-xs uppercase tracking-widest mb-2 flex items-center justify-center gap-2">
                  <Clock size={12} />
                  Time Remaining
                </div>
                <div className={`text-6xl md:text-8xl font-black font-mono tracking-tight ${urgentColor} ${
                  timeRemaining <= 60 ? 'animate-pulse' : ''
                }`}>
                  {formatTime(timeRemaining)}
                </div>
                {timeRemaining <= 300 && timeRemaining > 0 && (
                  <p className="text-red-400 text-sm mt-2 font-semibold">⚡ Final moments — anti-snipe extension active</p>
                )}
                {timeRemaining === 0 && (
                  <p className="text-white/50 text-sm mt-2">Auction ended — declaring winner...</p>
                )}
              </div>

              {/* Current Bid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 bg-white/[0.04] border border-white/10 rounded-2xl p-5">
                  <div className="text-white/40 text-xs uppercase tracking-widest mb-1 flex items-center gap-2">
                    <TrendingUp size={12} />
                    Highest Bid
                  </div>
                  <div className="text-4xl font-black text-orange-400">
                    ₹{highestBid.toLocaleString('en-IN')}
                  </div>
                  <div className="text-white/30 text-xs mt-1">
                    Base: ₹{auction.listing.basePrice.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 flex flex-col justify-center items-center">
                  <Users size={20} className="text-white/40 mb-1" />
                  <div className="text-3xl font-bold">{bidCount}</div>
                  <div className="text-white/40 text-xs">Total Bids</div>
                </div>
              </div>

              {/* Bid Input — always visible */}
              <div className={`bg-white/[0.04] border rounded-2xl p-5 ${!canBid ? 'border-orange-500/20' : 'border-white/10'}`}>

                {/* EMD banner when not yet paid */}
                {!canBid && (
                  <div className="flex items-center justify-between mb-4 bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Truck size={15} className="text-orange-400 shrink-0" />
                      <span className="text-orange-300 text-sm font-semibold">Pay EMD to enable bidding</span>
                    </div>
                    <button
                      onClick={handlePayEmd}
                      disabled={payingEmd}
                      className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 ml-3"
                    >
                      {payingEmd
                        ? <><Loader2 size={12} className="animate-spin" /> Paying...</>
                        : `Pay ₹${Math.round(auction.listing.basePrice * 0.03).toLocaleString('en-IN')} EMD`}
                    </button>
                  </div>
                )}

                <label className="text-sm text-white/60 block mb-3 font-semibold">
                  Place Your Bid
                  {canBid && <span className="ml-2 text-green-400 text-xs font-normal">● EMD paid — you can bid</span>}
                </label>

                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm ${canBid ? 'text-orange-400' : 'text-white/20'}`}>
                      ₹
                    </span>
                    <input
                      type="number"
                      value={bidInput}
                      onChange={(e) => setBidInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && canBid && placeBid()}
                      placeholder={canBid ? `Above ₹${highestBid.toLocaleString('en-IN')}` : 'Pay EMD above to unlock'}
                      disabled={!canBid || timeRemaining === 0}
                      className={`w-full bg-white/[0.06] border border-white/10 rounded-xl pl-8 pr-4 py-4 placeholder-white/20 focus:outline-none transition-colors text-lg font-semibold
                        ${canBid ? 'text-white focus:border-orange-500/60' : 'text-white/20 cursor-not-allowed opacity-50'}`}
                    />
                  </div>
                  <button
                    onClick={placeBid}
                    disabled={!canBid || timeRemaining === 0}
                    className="bg-orange-500 hover:bg-orange-600 disabled:opacity-30 disabled:cursor-not-allowed text-white px-8 py-4 rounded-xl font-bold transition-colors flex items-center gap-2 text-sm shrink-0"
                  >
                    <Zap size={16} />
                    Bid Now
                  </button>
                </div>

                <p className="text-white/30 text-xs mt-2">
                  {canBid
                    ? `Minimum bid: ₹${(highestBid + 1).toLocaleString('en-IN')} · Press Enter to bid`
                    : `EMD required: ₹${Math.round(auction.listing.basePrice * 0.03).toLocaleString('en-IN')} (3% of base price · fully refundable)`}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Bid Feed */}
        <div className="border-l border-white/[0.06] flex flex-col">
          <div className="border-b border-white/[0.06] px-5 py-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-orange-400" />
            <h2 className="font-semibold text-sm">Live Bid Feed</h2>
            {bidFeed.length > 0 && (
              <span className="ml-auto bg-orange-500/20 text-orange-400 text-xs font-bold px-2 py-0.5 rounded-full">
                {bidFeed.length}
              </span>
            )}
          </div>

          <div ref={feedRef} className="flex-1 overflow-y-auto p-4 space-y-2 max-h-[calc(100vh-200px)]">
            {bidFeed.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp size={32} className="mx-auto mb-3 text-white/10" />
                <p className="text-white/30 text-sm">No bids yet. Be the first!</p>
              </div>
            ) : (
              bidFeed.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl px-4 py-3 flex items-center justify-between transition-all ${
                    entry.isMine
                      ? 'bg-orange-500/15 border border-orange-500/30'
                      : 'bg-white/[0.04] border border-white/[0.06]'
                  }`}
                >
                  <div>
                    <div className={`text-xs font-semibold ${entry.isMine ? 'text-orange-400' : 'text-white/50'}`}>
                      {entry.isMine ? '⚡ You' : `Bidder #${entry.bidderId}`}
                    </div>
                    <div className="text-xs text-white/30">
                      {new Date(entry.ts).toLocaleTimeString('en-IN')}
                    </div>
                  </div>
                  <div className={`font-bold text-sm ${entry.isMine ? 'text-orange-400' : 'text-white'}`}>
                    ₹{entry.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Auction Info */}
          <div className="border-t border-white/[0.06] p-4 space-y-2">
            <div className="flex justify-between text-xs text-white/40">
              <span>Seller</span>
              <span className="text-white/60">{auction.listing.seller?.fullName || '—'}</span>
            </div>
            <div className="flex justify-between text-xs text-white/40">
              <span>EMD Required</span>
              <span className="text-white/60">
                ₹{(auction.listing.basePrice * 0.03).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-xs text-white/40">
              <span>Anti-Snipe</span>
              <span className="text-white/60">+5 min if bid in last 5 min</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
