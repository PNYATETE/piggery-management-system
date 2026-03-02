'use client';

import { useOffline } from '@/hooks/useOffline';
import { getSyncQueue } from '@/lib/offline';
import { useEffect, useState } from 'react';
import { Loader2, CheckCircle } from 'lucide-react';

export const SyncStatus = () => {
  const { isOnline } = useOffline();
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const checkSync = async () => {
      const queue = await getSyncQueue();
      setPendingSync(queue.filter(item => !item.synced).length);
    };
    checkSync();
    const interval = setInterval(checkSync, 5000);
    return () => clearInterval(interval);
  }, []);

  if (!isOnline) return null;

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      {syncing && (
        <>
          <Loader2 className="h-3 w-3 animate-spin" />
          Syncing...
        </>
      )}
      {!syncing && pendingSync === 0 && (
        <>
          <CheckCircle className="h-3 w-3 text-success" />
          Synced
        </>
      )}
      {!syncing && pendingSync > 0 && (
        <>
          <Loader2 className="h-3 w-3" />
          {pendingSync} pending
        </>
      )}
    </div>
  );
};
