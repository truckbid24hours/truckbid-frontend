'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { Truck, Users, MapPin, ArrowRight, Clock, ChevronRight, TrendingUp } from 'lucide-react';

interface Auction {
  id: string;
  status: string;
  scheduledStart: string;
  listing: {
    title: string;
    make: string;
    model: string;
    location: string;
    basePrice: number;
  };
}

export default function LandingPage() {
  const [liveAuctions, setLiveAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/auctions/live')
      .then((r) => setLiveAuctions(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      {/* Hero */}
      <section className="px-6 py-24 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 rounded-full px-4 py-1.5 text-orange-400 text-sm mb-8">
          <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse inline-block" />
          Live Auctions Active Now
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6 tracking-tight">
          India&apos;s First
          <br />
          <span className="text-orange-500">Live Truck</span>
          <br />
          Auction Platform
        </h1>
        <p className="text-xl text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
          Buy and sell commercial trucks through transparent, real-time online auctions. Get the
          best price with live bidding and instant winner declaration.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/trucks"
            className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-xl font-bold text-lg flex items-center gap-2 justify-center transition-colors"
          >
            Browse Auctions <ArrowRight size={20} />
          </Link>
          <Link
            href="/register"
            className="border border-white/20 hover:border-white/40 text-white px-8 py-4 rounded-xl font-bold text-lg transition-colors"
          >
            List Your Truck
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="px-6 py-12 border-y border-white/10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { label: 'Trucks Sold', value: '2,400+', Icon: Truck },
            { label: 'Registered Users', value: '8,500+', Icon: Users },
            { label: 'Cities', value: '120+', Icon: MapPin },
            { label: 'Avg. Time to Sell', value: '< 1 hr', Icon: Clock },
          ].map(({ label, value, Icon }) => (
            <div key={label}>
              <Icon className="text-orange-500 mx-auto mb-3" size={32} />
              <div className="text-3xl font-bold mb-1">{value}</div>
              <div className="text-white/50 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="px-6 py-20 max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'List',
              desc: 'Upload truck details, photos, and set a base price. Pay a small listing fee of ₹250.',
            },
            {
              step: '02',
              title: 'Bid',
              desc: 'Verified buyers pay a refundable EMD (3%) and participate in real-time live auctions.',
            },
            {
              step: '03',
              title: 'Buy',
              desc: 'Winner completes payment within 7 days. Losing bidders get their EMD refunded automatically.',
            },
          ].map((item, i) => (
            <div
              key={i}
              className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 relative overflow-hidden"
            >
              <div className="text-7xl font-black text-white/[0.04] absolute top-2 right-4 select-none pointer-events-none">
                {item.step}
              </div>
              <div className="text-2xl font-bold mb-3">{item.title}</div>
              <p className="text-white/50 text-sm leading-relaxed">{item.desc}</p>
              {i < 2 && (
                <ChevronRight
                  className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 text-orange-500 z-10"
                  size={24}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Live Auctions */}
      <section className="px-6 pb-20 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-orange-500" size={22} />
            <h2 className="text-2xl font-bold">Live Auctions</h2>
          </div>
          <Link
            href="/trucks"
            className="text-orange-400 hover:text-orange-300 flex items-center gap-1 text-sm transition-colors"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white/[0.04] border border-white/10 rounded-2xl h-64 animate-pulse" />
            ))}
          </div>
        ) : liveAuctions.length === 0 ? (
          <div className="text-center py-16 border border-white/10 rounded-2xl bg-white/[0.02]">
            <Truck size={48} className="mx-auto mb-4 text-white/20" />
            <p className="text-white/40 mb-4">No live auctions right now. Check back soon.</p>
            <Link href="/trucks" className="text-orange-400 hover:text-orange-300 text-sm transition-colors">
              Browse scheduled auctions →
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {liveAuctions.map((auction) => (
              <Link
                key={auction.id}
                href={`/auction/${auction.id}`}
                className="bg-white/[0.04] border border-white/10 hover:border-orange-500/40 rounded-2xl overflow-hidden transition-all hover:scale-[1.02] block"
              >
                <div className="h-40 bg-gradient-to-br from-orange-500/10 to-white/[0.02] flex items-center justify-center">
                  <Truck size={48} className="text-orange-500/50" />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse inline-block" />
                    <span className="text-green-400 text-xs font-semibold uppercase tracking-wide">
                      Live Now
                    </span>
                  </div>
                  <h3 className="font-bold mb-1 truncate">{auction.listing.title}</h3>
                  <p className="text-white/40 text-sm truncate">
                    {auction.listing.make} {auction.listing.model} · {auction.listing.location}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-orange-400 font-bold">
                      ₹{auction.listing.basePrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-white/30">Base Price</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Truck className="text-orange-500" size={18} />
          <span className="font-bold text-white/60 text-sm">TruckBid</span>
        </div>
        <p className="text-white/30 text-xs">
          © 2026 TruckBid. India&apos;s First Live Truck Auction Platform.
        </p>
      </footer>
    </div>
  );
}
