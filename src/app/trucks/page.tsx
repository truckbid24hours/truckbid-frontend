'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { Truck, Search, MapPin, Filter, Calendar, Clock } from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  make: string;
  model: string;
  year: number;
  kmDriven: number;
  location: string;
  basePrice: number;
  status: string;
  photos: string[];
  auction?: {
    id: string;
    status: string;
    scheduledStart: string;
    scheduledEnd: string;
  };
}

const STATUS_COLORS: Record<string, string> = {
  AUCTION_LIVE: 'text-green-400 bg-green-500/10 border-green-500/20',
  AUCTION_SCHEDULED: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  APPROVED: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  SOLD: 'text-white/40 bg-white/5 border-white/10',
};

function formatCountdown(dateStr: string): string {
  const diff = new Date(dateStr).getTime() - Date.now();
  if (diff <= 0) return 'Started';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  const s = Math.floor((diff % 60000) / 1000);
  return `${m}m ${s}s`;
}

export default function TrucksPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [filtered, setFiltered] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMake, setFilterMake] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterMax, setFilterMax] = useState('');

  useEffect(() => {
    api
      .get('/listings')
      .then((r) => {
        setListings(r.data);
        setFiltered(r.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const applyFilters = useCallback(() => {
    let result = listings;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.make.toLowerCase().includes(q) ||
          l.model.toLowerCase().includes(q)
      );
    }
    if (filterMake) result = result.filter((l) => l.make.toLowerCase().includes(filterMake.toLowerCase()));
    if (filterLocation) result = result.filter((l) => l.location.toLowerCase().includes(filterLocation.toLowerCase()));
    if (filterMax) result = result.filter((l) => l.basePrice <= parseFloat(filterMax));
    setFiltered(result);
  }, [listings, search, filterMake, filterLocation, filterMax]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  const makes = [...new Set(listings.map((l) => l.make))];

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Browse Trucks</h1>
          <p className="text-white/50">
            {filtered.length} truck{filtered.length !== 1 ? 's' : ''} available
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 mb-8 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Search trucks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/[0.06] border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
            />
          </div>

          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <select
              value={filterMake}
              onChange={(e) => setFilterMake(e.target.value)}
              className="w-full bg-white/[0.06] border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white focus:outline-none focus:border-orange-500/50 transition-colors text-sm appearance-none"
            >
              <option value="" className="bg-[#1a1a2e]">All Makes</option>
              {makes.map((m) => (
                <option key={m} value={m} className="bg-[#1a1a2e]">{m}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Location..."
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="w-full bg-white/[0.06] border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
            />
          </div>

          <input
            type="number"
            placeholder="Max Price (₹)"
            value={filterMax}
            onChange={(e) => setFilterMax(e.target.value)}
            className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
          />
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white/[0.04] border border-white/10 rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-white/10 rounded-2xl">
            <Truck size={48} className="mx-auto mb-4 text-white/20" />
            <p className="text-white/40">No trucks found matching your filters.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((listing) => {
              const isLive = listing.status === 'AUCTION_LIVE';
              const isScheduled = listing.status === 'AUCTION_SCHEDULED';
              const statusClass = STATUS_COLORS[listing.status] || 'text-white/40 bg-white/5 border-white/10';

              return (
                <Link
                  key={listing.id}
                  href={`/trucks/${listing.id}`}
                  className="bg-white/[0.04] border border-white/10 hover:border-orange-500/30 rounded-2xl overflow-hidden transition-all hover:scale-[1.01] block group"
                >
                  <div className="h-44 bg-gradient-to-br from-white/5 to-white/[0.02] flex items-center justify-center relative">
                    <Truck size={52} className="text-white/20 group-hover:text-orange-500/40 transition-colors" />
                    {isLive && (
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-green-500/20 border border-green-500/30 rounded-full px-3 py-1">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse inline-block" />
                        <span className="text-green-400 text-xs font-semibold">LIVE</span>
                      </div>
                    )}
                    <div className={`absolute top-3 right-3 text-xs font-semibold border rounded-full px-2.5 py-1 ${statusClass}`}>
                      {listing.status.replace('_', ' ')}
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold mb-1 truncate">{listing.title}</h3>
                    <p className="text-white/40 text-sm mb-3">
                      {listing.make} {listing.model} · {listing.year} · {listing.kmDriven.toLocaleString('en-IN')} km
                    </p>

                    <div className="flex items-center gap-1.5 text-white/40 text-xs mb-3">
                      <MapPin size={12} />
                      {listing.location}
                    </div>

                    {(isLive || isScheduled) && listing.auction && (
                      <div className="flex items-center gap-1.5 text-xs mb-3">
                        {isLive ? (
                          <>
                            <Clock size={12} className="text-green-400" />
                            <span className="text-green-400">Ends in {formatCountdown(listing.auction.scheduledEnd)}</span>
                          </>
                        ) : (
                          <>
                            <Calendar size={12} className="text-blue-400" />
                            <span className="text-blue-400">
                              Starts {new Date(listing.auction.scheduledStart).toLocaleDateString('en-IN')}
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                      <div>
                        <div className="text-orange-400 font-bold text-lg">
                          ₹{listing.basePrice.toLocaleString('en-IN')}
                        </div>
                        <div className="text-white/30 text-xs">Base Price</div>
                      </div>
                      {isLive ? (
                        <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg">
                          Bid Now
                        </span>
                      ) : (
                        <span className="border border-white/10 text-white/50 text-xs px-3 py-1.5 rounded-lg">
                          View Details
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
