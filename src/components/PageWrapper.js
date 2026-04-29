'use client';

import { usePathname } from 'next/navigation';

export default function PageWrapper({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  return (
    <main style={{ paddingTop: isAdmin ? '0' : '6rem', minHeight: '100vh' }}>
      {children}
    </main>
  );
}
