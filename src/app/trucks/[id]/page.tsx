'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import {
  Truck, MapPin, Calendar, Fuel, Gauge, FileText,
  ArrowLeft, Loader2, CheckCircle, AlertCircle, ExternalLink
} from 'lucide-react';

interface ListingDetail {
  id: string;
  title: string;
  make: string;
  model: string;
  year: number;
  kmDriven: number;
  location: string;
  basePrice: number;
  description: string;
  status: string;
  photos: string[];
  seller: { fullName: string; id: string };
  auction?: {
    id: string;
    status: string;
    scheduledStart: string;
    scheduledEnd: string;
  };
}

interface EmdStatus {
  status: string;
  amount: number;
}

export default function TruckDetailPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params.id as string;

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [emdStatus, setEmdStatus] = useState<EmdStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [payingEmd, setPayingEmd] = useState(false);
  const [emdError, setEmdError] = useState('');
  const [emdSuccess, setEmdSuccess] = useState(false);

  useEffect(() => {
    api
      .get(`/listings/${listingId}`)
      .then((r) => {
        setListing(r.data);
        if (r.data.auction) {
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          if (user.id) {
            api
              .get(`/auctions/${r.data.auction.id}/emd/status`)
              .then((eR) => setEmdStatus(eR.data))
              .catch(() => {});
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [listingId]);

  const handlePayEmd = async () => {
    if (!listing?.auction) return;
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }

    setPayingEmd(true);
    setEmdError('');
    try {
      await api.post(`/payments/emd/${listing.auction.id}`, {
        razorpayPayId: `sim_${Date.now()}`,
      });
      setEmdSuccess(true);
      setEmdStatus({ status: 'HELD', amount: listing.basePrice * 0.03 });
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setEmdError(msg || 'Payment failed. Please try again.');
    } finally {
      setPayingEmd(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="animate-spin text-orange-500" size={32} />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white">
        <Navbar />
        <div className="text-center py-32">
          <Truck size={48} className="mx-auto mb-4 text-white/20" />
          <p className="text-white/40">Listing not found.</p>
          <Link href="/trucks" className="mt-4 inline-block text-orange-400 hover:text-orange-300 text-sm">
            ← Back to listings
          </Link>
        </div>
      </div>
    );
  }

  const isLive = listing.status === 'AUCTION_LIVE';
  const isScheduled = listing.status === 'AUCTION_SCHEDULED';
  const emdAmount = listing.basePrice * 0.03;

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-10">
        <Link href="/trucks" className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-6">
          <ArrowLeft size={16} /> Back to listings
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Photo */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl h-72 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent" />
              <Truck size={80} className="text-white/20" />
              {isLive && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-green-500/20 border border-green-500/30 rounded-full px-4 py-1.5">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse inline-block" />
                  <span className="text-green-400 text-sm font-semibold">LIVE AUCTION</span>
                </div>
              )}
            </div>

            {/* Title & Basic Info */}
            <div>
              <h1 className="text-3xl font-bold mb-2">{listing.title}</h1>
              <div className="flex flex-wrap gap-4 text-white/50 text-sm">
                <span className="flex items-center gap-1"><MapPin size={14} />{listing.location}</span>
                <span className="flex items-center gap-1"><Calendar size={14} />{listing.year}</span>
                <span className="flex items-center gap-1"><Gauge size={14} />{listing.kmDriven.toLocaleString('en-IN')} km</span>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold mb-4 text-white/70 uppercase text-xs tracking-widest">Specifications</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Make', value: listing.make, Icon: Truck },
                  { label: 'Model', value: listing.model, Icon: Truck },
                  { label: 'Year', value: listing.year.toString(), Icon: Calendar },
                  { label: 'KM Driven', value: `${listing.kmDriven.toLocaleString('en-IN')} km`, Icon: Gauge },
                  { label: 'Location', value: listing.location, Icon: MapPin },
                  { label: 'Fuel Type', value: 'Diesel', Icon: Fuel },
                ].map(({ label, value, Icon }) => (
                  <div key={label} className="bg-white/[0.03] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-white/40 text-xs mb-1">
                      <Icon size={12} />
                      {label}
                    </div>
                    <div className="font-semibold text-sm">{value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold mb-3 text-white/70 uppercase text-xs tracking-widest flex items-center gap-2">
                <FileText size={14} /> Description
              </h2>
              <p className="text-white/60 text-sm leading-relaxed whitespace-pre-wrap">{listing.description}</p>
            </div>

            {/* Seller */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-500/20 rounded-full flex items-center justify-center">
                <span className="text-orange-400 font-bold text-sm">
                  {listing.seller.fullName[0]}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold">{listing.seller.fullName}</div>
                <div className="text-white/40 text-xs">Verified Seller</div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Price Card */}
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6">
              <div className="text-white/50 text-sm mb-1">Base Price</div>
              <div className="text-4xl font-black text-orange-400 mb-1">
                ₹{listing.basePrice.toLocaleString('en-IN')}
              </div>

              {listing.auction && (
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-white/50">
                    <span>Auction Status</span>
                    <span className={isLive ? 'text-green-400' : isScheduled ? 'text-blue-400' : 'text-white/40'}>
                      {listing.auction.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-white/50">
                    <span>Start</span>
                    <span className="text-white/80 text-xs">
                      {new Date(listing.auction.scheduledStart).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-white/50">
                    <span>End</span>
                    <span className="text-white/80 text-xs">
                      {new Date(listing.auction.scheduledEnd).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* EMD Section */}
            {(isLive || isScheduled) && listing.auction && (
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6">
                <h3 className="font-bold mb-3">Earnest Money Deposit</h3>
                <p className="text-white/50 text-xs mb-4 leading-relaxed">
                  Pay a refundable EMD of 3% to participate in bidding. Refunded to all losing bidders.
                </p>

                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-3 mb-4">
                  <div className="text-orange-400 font-bold text-xl">₹{emdAmount.toLocaleString('en-IN')}</div>
                  <div className="text-white/40 text-xs">3% of base price · Fully refundable</div>
                </div>

                {emdStatus?.status === 'HELD' || emdSuccess ? (
                  <div className="flex items-center gap-2 text-green-400 text-sm bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-3">
                    <CheckCircle size={16} />
                    EMD Paid — You can bid!
                  </div>
                ) : (
                  <>
                    {emdError && (
                      <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-3">
                        <AlertCircle size={16} />
                        {emdError}
                      </div>
                    )}
                    <button
                      onClick={handlePayEmd}
                      disabled={payingEmd}
                      className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      {payingEmd ? (
                        <><Loader2 size={16} className="animate-spin" /> Processing...</>
                      ) : (
                        'Pay EMD to Bid'
                      )}
                    </button>
                  </>
                )}

                {(isLive || (emdStatus?.status === 'HELD') || emdSuccess) && (
                  <Link
                    href={`/auction/${listing.auction.id}`}
                    className="mt-3 w-full border border-orange-500/30 hover:border-orange-500 text-orange-400 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    Enter Auction Room <ExternalLink size={14} />
                  </Link>
                )}
              </div>
            )}

            {!listing.auction && (
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 text-center">
                <Clock className="mx-auto mb-2 text-white/30" size={28} />
                <p className="text-white/40 text-sm">No auction scheduled yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Clock({ className, size }: { className?: string; size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
