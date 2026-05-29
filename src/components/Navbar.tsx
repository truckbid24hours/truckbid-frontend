'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Truck, User, LogOut, LayoutDashboard } from 'lucide-react';

interface UserInfo {
  id: string;
  fullName: string;
  role: string;
}

export default function Navbar() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) setUser(JSON.parse(raw));
    } catch {
      // ignore parse errors
    }
  }, [pathname]);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/');
  };

  const dashboardHref =
    user?.role === 'SELLER' || user?.role === 'BOTH'
      ? '/dashboard/seller'
      : '/dashboard/buyer';

  return (
    <nav className="border-b border-white/10 bg-[#0A0A0F]/95 backdrop-blur-sm sticky top-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Truck className="text-orange-500" size={26} />
          <span className="text-xl font-bold tracking-tight">TruckBid</span>
        </Link>

        <div className="flex items-center gap-5">
          <Link
            href="/trucks"
            className={`text-sm transition-colors ${
              pathname.startsWith('/trucks') ? 'text-orange-400' : 'text-white/60 hover:text-white'
            }`}
          >
            Browse
          </Link>

          {user ? (
            <>
              <Link
                href={dashboardHref}
                className="flex items-center gap-1.5 text-sm text-white/60 hover:text-white transition-colors"
              >
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-sm text-white/60">
                  <User size={15} className="text-orange-400" />
                  {user.fullName.split(' ')[0]}
                </span>
                <button
                  onClick={logout}
                  title="Logout"
                  className="text-white/30 hover:text-red-400 transition-colors"
                >
                  <LogOut size={15} />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-white/60 hover:text-white transition-colors">
                Login
              </Link>
              <Link
                href="/register"
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
