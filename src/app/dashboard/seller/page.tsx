'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import {
  Truck, Plus, Calendar, MapPin, TrendingUp,
  Clock, CheckCircle, XCircle, Loader2, ExternalLink
} from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  make: string;
  model: string;
  year: number;
  location: string;
  basePrice: number;
  status: string;
  listingFeePaid: boolean;
  createdAt: string;
  auction?: {
    id: string;
    status: string;
    scheduledStart: string;
    scheduledEnd: string;
    finalPrice?: number;
    winningBidderId?: string;
  };
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT: { label: 'Draft', color: 'text-white/40 bg-white/5 border-white/10' },
  PENDING_APPROVAL: { label: 'Pending Approval', color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
  APPROVED: { label: 'Approved', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  AUCTION_SCHEDULED: { label: 'Auction Scheduled', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  AUCTION_LIVE: { label: 'Live Now', color: 'text-green-400 bg-green-500/10 border-green-500/20' },
  SOLD: { label: 'Sold', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
  UNSOLD: { label: 'Unsold', color: 'text-red-400 bg-red-500/10 border-red-500/20' },
  CANCELLED: { label: 'Cancelled', color: 'text-white/30 bg-white/5 border-white/10' },
};

export default function SellerDashboard() {
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.fullName || 'Seller');

    api
      .get('/listings/my')
      .then((r) => setListings(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const stats = {
    total: listings.length,
    live: listings.filter((l) => l.status === 'AUCTION_LIVE').length,
    sold: listings.filter((l) => l.status === 'SOLD').length,
    pending: listings.filter((l) => l.status === 'PENDING_APPROVAL').length,
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Seller Dashboard</h1>
            <p className="text-white/50 text-sm mt-1">Welcome back, {userName.split(' ')[0]}</p>
          </div>
          <Link
            href="/dashboard/seller/new"
            className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            List a Truck
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Listings', value: stats.total, Icon: Truck, color: 'text-white' },
            { label: 'Live Now', value: stats.live, Icon: TrendingUp, color: 'text-green-400' },
            { label: 'Sold', value: stats.sold, Icon: CheckCircle, color: 'text-orange-400' },
            { label: 'Pending Review', value: stats.pending, Icon: Clock, color: 'text-yellow-400' },
          ].map(({ label, value, Icon, color }) => (
            <div key={label} className="bg-white/[0.04] border border-white/10 rounded-2xl p-5">
              <Icon size={20} className={`${color} mb-3`} />
              <div className={`text-3xl font-bold ${color}`}>{value}</div>
              <div className="text-white/40 text-xs mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Listings */}
        <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h2 className="font-semibold">Your Listings</h2>
            <span className="text-white/40 text-sm">{listings.length} total</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="animate-spin text-orange-500" size={28} />
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-16">
              <Truck size={40} className="mx-auto mb-4 text-white/20" />
              <p className="text-white/40 mb-4">No listings yet.</p>
              <Link href="/dashboard/seller/new" className="text-orange-400 hover:text-orange-300 text-sm transition-colors">
                Create your first listing →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {listings.map((listing) => {
                const statusCfg = STATUS_CONFIG[listing.status] || STATUS_CONFIG.DRAFT;
                const isLive = listing.status === 'AUCTION_LIVE';

                return (
                  <div key={listing.id} className="px-6 py-5 flex items-center gap-4 hover:bg-white/[0.02] transition-colors">
                    <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <Truck size={20} className="text-orange-500/70" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold truncate">{listing.title}</h3>
                        <span className={`text-xs font-semibold border rounded-full px-2.5 py-0.5 ${statusCfg.color} ${isLive ? 'animate-pulse' : ''}`}>
                          {isLive && <span className="inline-block w-1.5 h-1.5 bg-green-400 rounded-full mr-1 animate-pulse" />}
                          {statusCfg.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 text-white/40 text-xs">
                        <span className="flex items-center gap-1">
                          <Truck size={11} />{listing.make} {listing.model} · {listing.year}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={11} />{listing.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <TrendingUp size={11} />₹{listing.basePrice.toLocaleString('en-IN')}
                        </span>
                        {listing.auction && (
                          <span className="flex items-center gap-1">
                            <Calendar size={11} />
                            {new Date(listing.auction.scheduledStart).toLocaleDateString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!listing.listingFeePaid && (
                        <span className="flex items-center gap-1 text-xs text-red-400">
                          <XCircle size={12} />Fee Unpaid
                        </span>
                      )}
                      {isLive && listing.auction && (
                        <Link
                          href={`/auction/${listing.auction.id}`}
                          className="flex items-center gap-1.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 text-green-400 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <ExternalLink size={12} />
                          View Live
                        </Link>
                      )}
                      <Link
                        href={`/trucks/${listing.id}`}
                        className="text-white/30 hover:text-white/60 transition-colors"
                      >
                        <ExternalLink size={16} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
