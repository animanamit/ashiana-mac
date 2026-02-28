'use client';

import { useTimezone } from '@/lib/timezone-context';

export const TimezoneToggle = () => {
  const { timezone, toggleTimezone, getTimezoneLabel } = useTimezone();
  
  const currentFlag = timezone === 'Asia/Singapore' ? '🇸🇬' : '🇮🇳';
  const nextFlag = timezone === 'Asia/Singapore' ? '🇮🇳' : '🇸🇬';
  
  return (
    <button
      onClick={toggleTimezone}
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors bg-background border border-border rounded-lg hover:bg-accent"
      title={`Switch to ${timezone === 'Asia/Singapore' ? 'India' : 'Singapore'} time`}
    >
      <span className="text-base">{currentFlag}</span>
      <span className="text-muted-foreground/50">→</span>
      <span className="text-base">{nextFlag}</span>
    </button>
  );
};