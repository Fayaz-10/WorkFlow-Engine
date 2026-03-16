'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import authStorage from '@/lib/auth-storage';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    console.log('[DashboardLayout] Checking authentication...');
    const isAuth = authStorage.isAuthenticated();
    console.log('[DashboardLayout] Auth status:', isAuth);

    if (!isAuth) {
      console.log('[DashboardLayout] Not authenticated, redirecting to /login');
      router.push('/login');
    } else {
      console.log('[DashboardLayout] Authenticated, allowing access');
      setIsChecking(false);
    }
  }, [router]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Verifying authentication...</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {children}
    </div>
  );
}
