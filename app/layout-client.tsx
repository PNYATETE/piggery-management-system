'use client';

import React from "react"

import { useEffect } from 'react';
import { OfflineIndicator } from '@/components/offline/offline-indicator';

export const LayoutClient = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.log('Service Worker registration failed:', err);
      });
    }
  }, []);

  return (
    <>
      {children}
      {/* Temporarily disabled OfflineIndicator for debugging */}
      {/* <OfflineIndicator /> */}
    </>
  );
};
