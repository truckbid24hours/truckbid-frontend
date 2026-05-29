'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import { Truck, ArrowLeft, Loader2, CheckCircle, AlertCircle, Upload } from 'lucide-react';

interface ListingForm {
  title: string;
  make: string;
  model: string;
  year: string;
  kmDriven: string;
  location: string;
  basePrice: string;
  description: string;
}

type Step = 'form' | 'payment' | 'done';

const TRUCK_MAKES = ['Tata', 'Ashok Leyland', 'Eicher', 'Mahindra', 'BharatBenz', 'Volvo', 'MAN', 'AMW', 'Force', 'Other'];

export default function NewListingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listingId, setListingId] = useState('');

  const [form, setForm] = useState<ListingForm>({
    title: '',
    make: '',
    model: '',
    year: '',
    kmDriven: '',
    location: '',
    basePrice: '',
    description: '',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        year: parseInt(form.year),
        kmDriven: parseInt(form.kmDriven),
        basePrice: parseFloat(form.basePrice),
        photos: [],
      };
      const res = await api.post('/listings', payload);
      setListingId(res.data.id);
      setStep('payment');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || 'Failed to create listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayFee = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post(`/payments/listing-fee/${listingId}`, {
        razorpayPayId: `sim_fee_${Date.now()}`,
      });
      setStep('done');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done') {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white">
        <Navbar />
        <div className="max-w-md mx-auto px-6 py-24 text-center">
          <div className="w-20 h-20 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Listing Submitted!</h1>
          <p className="text-white/50 text-sm mb-6 leading-relaxed">
            Your truck has been listed and is pending admin approval. You&apos;ll be notified once it&apos;s reviewed.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/dashboard/seller"
              className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
            >
              View Dashboard
            </Link>
            <button
              onClick={() => { setStep('form'); setForm({ title:'',make:'',model:'',year:'',kmDriven:'',location:'',basePrice:'',description:'' }); }}
              className="border border-white/10 hover:border-white/20 text-white/60 hover:text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
            >
              List Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'payment') {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white">
        <Navbar />
        <div className="max-w-md mx-auto px-6 py-16">
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 text-center">
            <Truck size={40} className="mx-auto mb-4 text-orange-500" />
            <h1 className="text-2xl font-bold mb-2">Pay Listing Fee</h1>
            <p className="text-white/50 text-sm mb-6 leading-relaxed">
              Your listing has been created. Pay a one-time fee of ₹250 to submit it for admin approval.
            </p>

            <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl px-6 py-4 mb-6">
              <div className="text-orange-400 text-3xl font-black">₹250</div>
              <div className="text-white/40 text-xs mt-1">One-time listing fee · Non-refundable</div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-4">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <button
              onClick={handlePayFee}
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Processing...</> : 'Pay ₹250 & Submit'}
            </button>
            <p className="text-white/30 text-xs mt-3">
              Secured by Razorpay · Listing will be reviewed within 24 hours
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Navbar />

      <div className="max-w-3xl mx-auto px-6 py-10">
        <Link href="/dashboard/seller" className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-6">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>

        <h1 className="text-2xl font-bold mb-2">List Your Truck</h1>
        <p className="text-white/50 text-sm mb-8">Fill in the details about your truck. A listing fee of ₹250 is required.</p>

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-6">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmitListing} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-sm text-white/60 uppercase tracking-widest">Basic Information</h2>

            <div>
              <label className="text-sm text-white/60 block mb-1.5">Listing Title *</label>
              <input
                name="title"
                required
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Tata 1109 Open Body Truck 2020"
                className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-white/60 block mb-1.5">Make *</label>
                <select
                  name="make"
                  required
                  value={form.make}
                  onChange={handleChange}
                  className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500/50 transition-colors text-sm appearance-none"
                >
                  <option value="" className="bg-[#1a1a2e]">Select Make</option>
                  {TRUCK_MAKES.map((m) => (
                    <option key={m} value={m} className="bg-[#1a1a2e]">{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-1.5">Model *</label>
                <input
                  name="model"
                  required
                  value={form.model}
                  onChange={handleChange}
                  placeholder="e.g. 1109, 2518, Pro 3118"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-white/60 block mb-1.5">Year *</label>
                <input
                  name="year"
                  type="number"
                  required
                  min={1990}
                  max={new Date().getFullYear()}
                  value={form.year}
                  onChange={handleChange}
                  placeholder="2020"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                />
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-1.5">KM Driven *</label>
                <input
                  name="kmDriven"
                  type="number"
                  required
                  min={0}
                  value={form.kmDriven}
                  onChange={handleChange}
                  placeholder="150000"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                />
              </div>
            </div>
          </div>

          {/* Pricing & Location */}
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-sm text-white/60 uppercase tracking-widest">Pricing & Location</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-white/60 block mb-1.5">Base Price (₹) *</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-400 font-bold text-sm">₹</span>
                  <input
                    name="basePrice"
                    type="number"
                    required
                    min={10000}
                    value={form.basePrice}
                    onChange={handleChange}
                    placeholder="500000"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg pl-8 pr-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                  />
                </div>
                <p className="text-white/30 text-xs mt-1">EMD will be 3% of this amount</p>
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-1.5">Location *</label>
                <input
                  name="location"
                  required
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Mumbai, Maharashtra"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6">
            <h2 className="font-semibold text-sm text-white/60 uppercase tracking-widest mb-4">Description</h2>
            <textarea
              name="description"
              required
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the truck condition, engine status, any modifications, service history..."
              className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm resize-none"
            />
          </div>

          {/* Photos Placeholder */}
          <div className="bg-white/[0.04] border border-dashed border-white/20 rounded-2xl p-8 text-center">
            <Upload size={32} className="mx-auto mb-3 text-white/30" />
            <p className="text-white/40 text-sm">Photo upload coming soon</p>
            <p className="text-white/20 text-xs mt-1">Your listing will be submitted without photos for now</p>
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <Link
              href="/dashboard/seller"
              className="flex-1 border border-white/10 hover:border-white/20 text-white/60 hover:text-white py-3 rounded-xl font-semibold text-sm text-center transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : (
                <><Truck size={16} /> Continue to Payment</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
