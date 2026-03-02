'use client';

import { useOffline } from '@/hooks/useOffline';
import { WifiOff, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';

export const OfflineIndicator = () => {
  const { isOnline } = useOffline();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className={`fixed bottom-4 right-4 z-50 rounded-lg shadow-lg px-4 py-2 flex items-center gap-2 text-sm font-medium transition-all ${
      isOnline 
        ? 'bg-success text-success-foreground' 
        : 'bg-destructive text-destructive-foreground animate-pulse'
    }`}>
      {isOnline ? (
        <>
          <Wifi className="h-4 w-4" />
          Online
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4" />
          Offline - Changes will sync
        </>
      )}
    </div>
  );
};
