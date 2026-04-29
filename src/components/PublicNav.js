'use client';

import { usePathname } from 'next/navigation';

export default function PublicNav() {
  const pathname = usePathname();

  // Hide the public nav entirely inside the admin section
  if (pathname?.startsWith('/admin')) return null;

  return (
    <nav className="glass-panel" style={{ position: 'fixed', top: '1rem', left: '1rem', right: '1rem', zIndex: 100, padding: '1rem 2rem', borderRadius: '100px' }}>
      <div className="flex justify-between items-center">
        <div style={{ fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
          Digital<span className="text-gradient">Heroes</span>
        </div>
        <div className="flex gap-4">
          <a href="/login"   className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>Login</a>
          <a href="/signup"  className="btn btn-primary"   style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>Subscribe</a>
        </div>
      </div>
    </nav>
  );
}
