'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Truck, Eye, EyeOff, Loader2 } from 'lucide-react';

type Step = 'register' | 'otp';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('register');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    role: 'BUYER',
  });
  const [otp, setOtp] = useState('');
  const [userId, setUserId] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/register', form);
      setUserId(res.data.userId || res.data.id || '');
      setStep('otp');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/verify-otp', { userId, otp });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      const role = res.data.user?.role;
      if (role === 'SELLER' || role === 'BOTH') {
        router.push('/dashboard/seller');
      } else {
        router.push('/dashboard/buyer');
      }
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0F] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 justify-center mb-8">
          <Truck className="text-orange-500" size={28} />
          <span className="text-2xl font-bold">TruckBid</span>
        </Link>

        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8">
          {step === 'register' ? (
            <>
              <h1 className="text-2xl font-bold mb-2">Create Account</h1>
              <p className="text-white/50 text-sm mb-6">Join India&apos;s first live truck auction platform</p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="text-sm text-white/60 block mb-1.5">Full Name</label>
                  <input
                    name="fullName"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Rajesh Kumar"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                  />
                </div>

                <div>
                  <label className="text-sm text-white/60 block mb-1.5">Phone Number</label>
                  <input
                    name="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                  />
                </div>

                <div>
                  <label className="text-sm text-white/60 block mb-1.5">Email</label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="rajesh@example.com"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                  />
                </div>

                <div>
                  <label className="text-sm text-white/60 block mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Minimum 6 characters"
                      className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 pr-12 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-sm text-white/60 block mb-1.5">I want to</label>
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500/50 transition-colors text-sm appearance-none cursor-pointer"
                  >
                    <option value="BUYER" className="bg-[#1a1a2e]">Buy trucks</option>
                    <option value="SELLER" className="bg-[#1a1a2e]">Sell trucks</option>
                    <option value="BOTH" className="bg-[#1a1a2e]">Buy &amp; Sell trucks</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? <><Loader2 size={16} className="animate-spin" /> Creating Account...</> : 'Create Account'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-2">Verify OTP</h1>
              <p className="text-white/50 text-sm mb-6">
                Enter the OTP sent to <span className="text-orange-400">{form.phone}</span>
              </p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
                  {error}
                </div>
              )}

              <form onSubmit={handleOtp} className="space-y-4">
                <div>
                  <label className="text-sm text-white/60 block mb-1.5">OTP Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => { setOtp(e.target.value); setError(''); }}
                    placeholder="Enter 6-digit OTP"
                    className="w-full bg-white/[0.06] border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-colors text-sm tracking-widest text-center text-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 size={16} className="animate-spin" /> Verifying...</> : 'Verify & Continue'}
                </button>

                <button
                  type="button"
                  onClick={() => { setStep('register'); setError(''); }}
                  className="w-full text-white/40 hover:text-white/70 text-sm transition-colors py-2"
                >
                  ← Back to registration
                </button>
              </form>
            </>
          )}

          <p className="text-center text-white/40 text-sm mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-orange-400 hover:text-orange-300 transition-colors">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
