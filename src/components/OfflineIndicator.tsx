import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-md bg-amber-700 px-3 py-2 text-xs font-medium text-white shadow-md no-print">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Local register data active</span>
    </div>
  );
};
